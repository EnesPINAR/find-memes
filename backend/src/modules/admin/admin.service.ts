import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PushNotificationsService } from '../../common/notifications/push-notifications.service';
import { StorageService } from '../storage/storage.service';
import { AdminLockService } from './admin-lock.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminPermissionsDto } from './dto/update-admin-permissions.dto';
import {
  DEFAULT_ADMIN_PERMISSIONS,
  resolveAdminPermissions,
} from '../../common/constants/admin-permissions';
import {
  DetectiveRequestStatus,
  RequestStatus,
  MemeStatus,
  ReportStatus,
  Role,
} from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
    private lockService: AdminLockService,
    private pushNotifications: PushNotificationsService,
  ) {}

  acquireMemeLock(
    memeId: string,
    adminId: string,
    username: string,
    action?: string,
  ) {
    return this.lockService.acquireLock(memeId, adminId, username, action);
  }

  releaseMemeLock(memeId: string, adminId: string) {
    return this.lockService.releaseLock(memeId, adminId);
  }

  // ==================== PENDING MEMES (UPLOAD REQUESTS) ====================

  async getPendingMemes() {
    const pending = await this.prisma.meme.findMany({
      where: { status: MemeStatus.PENDING },
      orderBy: { createdAt: 'desc' },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        uploader: {
          select: {
            id: true,
            username: true,
            fullName: true,
          },
        },
      },
    });

    return pending.map((m) => ({
      id: m.id,
      title: m.title,
      uploaderName: m.uploader?.username || m.uploader?.fullName || 'anonim',
      tags: m.tags.map((t) => t.tag.name),
      imageUrl: m.mediaUrl,
      thumbnailUrl: m.thumbnailUrl || null,
      mediaType: m.mediaType,
      ...(Array.isArray((m as any).mediaItems) && (m as any).mediaItems.length > 1
        ? { mediaItems: (m as any).mediaItems }
        : {}),
      aspectRatio: m.aspectRatio,
      submittedAt: m.createdAt.toISOString(),
      source: 'direct_upload',
      lockedBy: this.lockService.getLock(m.id),
    }));
  }

  async approvePendingMeme(
    memeId: string,
    dto?: { title?: string; tags?: string[]; aspectRatio?: number },
    adminUserId?: string,
  ) {
    this.lockService.assertCanActOnMeme(memeId, adminUserId);
    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
    });

    if (!meme) {
      throw new NotFoundException('Meme bulunamadı');
    }

    if (meme.status === MemeStatus.ACTIVE) {
      throw new BadRequestException('Bu meme zaten onaylanmış ve yayında');
    }

    await this.prisma.$transaction(async (tx) => {
      // 1. Update meme info & status to ACTIVE
      await tx.meme.update({
        where: { id: memeId },
        data: {
          status: MemeStatus.ACTIVE,
          ...(adminUserId ? { approvedById: adminUserId } : {}),
          ...(dto?.title ? { title: dto.title.trim() } : {}),
          ...(dto?.aspectRatio ? { aspectRatio: Number(dto.aspectRatio) } : {}),
        },
      });

      // 2. If tags are provided, update them
      if (dto?.tags && Array.isArray(dto.tags)) {
        await tx.memeTag.deleteMany({ where: { memeId } });
        for (const tagName of dto.tags) {
          const clean = tagName.trim().toLowerCase();
          if (!clean) continue;
          const tag = await tx.tag.upsert({
            where: { name: clean },
            create: { name: clean },
            update: {},
          });
          await tx.memeTag.create({
            data: {
              memeId,
              tagId: tag.id,
            },
          });
        }
      }

      if (meme.detectiveSuggestionId) {
        const linkedSug = await tx.detectiveSuggestion.update({
          where: { id: meme.detectiveSuggestionId },
          data: { addedToSystem: true },
          select: { requestId: true },
        }).catch(() => null);

        if (linkedSug?.requestId) {
          await tx.detectiveRequest.update({
            where: { id: linkedSug.requestId },
            data: { addedToSystem: true },
          }).catch(() => null);
        }
      }

      if (meme.mediaUrl) {
        const uploadsMatch = meme.mediaUrl.match(/(\/uploads\/.+)$/);
        const normalizedPath = uploadsMatch ? uploadsMatch[1] : null;
        await tx.detectiveRequest.updateMany({
          where: {
            status: DetectiveRequestStatus.SOLVED,
            addedToSystem: false,
            suggestions: {
              some: {
                isCorrect: true,
                OR: [
                  { memeUrl: meme.mediaUrl },
                  ...(normalizedPath ? [{ memeUrl: { endsWith: normalizedPath } }] : []),
                ],
              },
            },
          },
          data: { addedToSystem: true },
        });
      }

      if (meme.uploaderId) {
        const finalTitle = dto?.title ? dto.title.trim() : meme.title;
        await tx.notification.create({
          data: {
            userId: meme.uploaderId,
            type: 'meme_approved',
            title: 'Meme’in Onaylandı ve Yayında! 🎉',
            message: `"${finalTitle}" başlıklı meme’in moderatör onayından geçti ve keşfette yayınlandı.`,
            targetType: 'meme',
            targetId: meme.id,
          },
        });
      }
    });

    if (adminUserId) {
      this.lockService.releaseLock(memeId, adminUserId);
    }

    if (meme.uploaderId) {
      const finalTitle = dto?.title ? dto.title.trim() : meme.title;
      void this.pushNotifications.sendPushToUser(meme.uploaderId, {
        title: 'Meme’in Onaylandı ve Yayında! 🎉',
        body: `"${finalTitle}" başlıklı meme’in moderatör onayından geçti ve keşfette yayınlandı.`,
        data: { type: 'meme_approved', targetType: 'meme', targetId: meme.id },
      });
    }

    return {
      message: 'Meme başarıyla onaylandı ve yayına alındı! 🚀',
    };
  }

  async rejectPendingMeme(memeId: string, reason?: string, adminUserId?: string) {
    this.lockService.assertCanActOnMeme(memeId, adminUserId);
    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
    });

    if (!meme) {
      throw new NotFoundException('Meme bulunamadı');
    }

    const cleanReason = reason?.trim() || 'Moderasyon kurallarına uygun değil';

    await this.prisma.$transaction(async (tx) => {
      await tx.meme.update({
        where: { id: memeId },
        data: {
          status: MemeStatus.DELETED,
          ...(meme.detectiveSuggestionId ? { detectiveSuggestionId: null } : {}),
        },
      });

      if (meme.detectiveSuggestionId) {
        const sug = await tx.detectiveSuggestion.update({
          where: { id: meme.detectiveSuggestionId },
          data: { addedToSystem: false },
          select: { requestId: true },
        }).catch(() => null);

        if (sug?.requestId) {
          await tx.detectiveRequest.updateMany({
            where: {
              id: sug.requestId,
              correctSuggestionId: meme.detectiveSuggestionId,
            },
            data: { addedToSystem: false },
          });
        }
      }
    });

    if (meme.uploaderId) {
      const notifTitle = 'Meme Yükleme İsteğin Reddedildi';
      const notifBody = `"${meme.title}" başlıklı meme'in reddedildi. Sebep: ${cleanReason}`;
      await this.prisma.notification.create({
        data: {
          userId: meme.uploaderId,
          type: 'meme_rejected',
          title: notifTitle,
          message: notifBody,
          targetType: 'meme',
          targetId: meme.id,
        },
      });
      void this.pushNotifications.sendPushToUser(meme.uploaderId, {
        title: notifTitle,
        body: notifBody,
        data: { type: 'meme_rejected', targetType: 'meme', targetId: meme.id },
      });
    }

    if (adminUserId) {
      this.lockService.releaseLock(memeId, adminUserId);
    }

    return {
      message: 'Meme yükleme isteği reddedildi ve pasife alındı',
    };
  }

  // ==================== DELETE REQUESTS ====================

  async getDeleteRequests(status: RequestStatus = RequestStatus.PENDING) {
    const rows = await this.prisma.memeDeleteRequest.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
      include: {
        meme: {
          select: {
            id: true,
            title: true,
            mediaUrl: true,
            thumbnailUrl: true,
            mediaType: true,
            aspectRatio: true,
            status: true,
            rating: true,
            ratingCount: true,
          },
        },
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
          },
        },
      },
    });

    return rows.map((r) => ({
      ...r,
      lockedBy: this.lockService.getLock(r.memeId),
    }));
  }

  async approveDeleteRequest(requestId: string, adminUserId?: string) {
    const request = await this.prisma.memeDeleteRequest.findUnique({
      where: { id: requestId },
      include: { meme: true },
    });

    if (!request) {
      throw new NotFoundException('Silme talebi bulunamadı');
    }

    this.lockService.assertCanActOnMeme(request.memeId, adminUserId);

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Bu talep zaten işlenmiş');
    }

    // Process approval
    await this.prisma.$transaction(async (tx) => {
      // 1. Update request status to APPROVED
      await tx.memeDeleteRequest.update({
        where: { id: requestId },
        data: {
          status: RequestStatus.APPROVED,
          ...(adminUserId ? { reviewedById: adminUserId } : {}),
        },
      });

      // 2. Mark meme as DELETED (soft-delete: keep media file intact)
      await tx.meme.update({
        where: { id: request.memeId },
        data: { status: MemeStatus.DELETED },
      });
    });

    if (adminUserId) {
      this.lockService.releaseLock(request.memeId, adminUserId);
    }

    if (request.userId && request.userId !== adminUserId) {
      void this.pushNotifications.createAndPushNotification({
        userId: request.userId,
        type: 'delete_request',
        title: 'Silme Talebin Onaylandı ✅',
        message: `"${request.meme.title}" başlıklı meme için gönderdiğin silme talebi onaylandı ve meme yayından kaldırıldı.`,
        targetType: 'meme',
        targetId: request.memeId,
      });
    }

    return {
      message: 'Silme talebi onaylandı, meme pasife alındı ve yayından kaldırıldı',
    };
  }

  async rejectDeleteRequest(requestId: string, note?: string, adminUserId?: string) {
    const request = await this.prisma.memeDeleteRequest.findUnique({
      where: { id: requestId },
      include: { meme: { select: { title: true } } },
    });

    if (!request) {
      throw new NotFoundException('Silme talebi bulunamadı');
    }

    this.lockService.assertCanActOnMeme(request.memeId, adminUserId);

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Bu talep zaten işlenmiş');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.memeDeleteRequest.update({
        where: { id: requestId },
        data: {
          status: RequestStatus.REJECTED,
          note: note ? note : request.note,
          ...(adminUserId ? { reviewedById: adminUserId } : {}),
        },
      });

      // Revert meme status back to ACTIVE
      await tx.meme.update({
        where: { id: request.memeId },
        data: { status: MemeStatus.ACTIVE },
      });
    });

    if (adminUserId) {
      this.lockService.releaseLock(request.memeId, adminUserId);
    }

    if (request.userId && request.userId !== adminUserId) {
      const cleanNote = note?.trim();
      const memeTitle = request.meme?.title || 'Meme';
      void this.pushNotifications.createAndPushNotification({
        userId: request.userId,
        type: 'delete_request',
        title: 'Silme Talebin Reddedildi',
        message: cleanNote
          ? `"${memeTitle}" için gönderdiğin silme talebi reddedildi. Not: ${cleanNote}`
          : `"${memeTitle}" için gönderdiğin silme talebi incelendi ve reddedildi.`,
        targetType: 'meme',
        targetId: request.memeId,
      });
    }

    return {
      message: 'Silme talebi reddedildi, meme aktif duruma geri getirildi',
    };
  }

  // ==================== SUGGESTED TAGS ====================

  async getSuggestedTags(status: RequestStatus = RequestStatus.PENDING) {
    const rows = await this.prisma.suggestedTag.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
      include: {
        meme: {
          select: {
            id: true,
            title: true,
            mediaUrl: true,
            thumbnailUrl: true,
            mediaType: true,
          },
        },
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
          },
        },
      },
    });

    return rows.map((r) => ({
      ...r,
      lockedBy: this.lockService.getLock(r.memeId),
    }));
  }

  async approveSuggestedTag(suggestionId: string, adminUserId?: string) {
    const suggestion = await this.prisma.suggestedTag.findUnique({
      where: { id: suggestionId },
    });

    if (!suggestion) {
      throw new NotFoundException('Etiket önerisi bulunamadı');
    }

    this.lockService.assertCanActOnMeme(suggestion.memeId, adminUserId);

    if (suggestion.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Bu etiket önerisi zaten işlenmiş');
    }

    await this.prisma.$transaction(async (tx) => {
      // 1. Ensure tag exists in Tag table
      const tag = await tx.tag.upsert({
        where: { name: suggestion.tagName },
        update: {},
        create: { name: suggestion.tagName },
      });

      // 2. Associate tag with meme
      await tx.memeTag.upsert({
        where: {
          memeId_tagId: {
            memeId: suggestion.memeId,
            tagId: tag.id,
          },
        },
        update: {},
        create: {
          memeId: suggestion.memeId,
          tagId: tag.id,
        },
      });

      // 3. Update suggestion status to APPROVED
      await tx.suggestedTag.update({
        where: { id: suggestionId },
        data: {
          status: RequestStatus.APPROVED,
          ...(adminUserId ? { reviewedById: adminUserId } : {}),
        },
      });
    });

    if (adminUserId) {
      this.lockService.releaseLock(suggestion.memeId, adminUserId);
    }

    if (suggestion.userId && suggestion.userId !== adminUserId) {
      void this.pushNotifications.createAndPushNotification({
        userId: suggestion.userId,
        type: 'tag_approved',
        title: 'Etiket Önerin Onaylandı! 🏷️',
        message: `Önerdiğin "#${suggestion.tagName}" etiketi onaylandı ve meme'e eklendi.`,
        targetType: 'meme',
        targetId: suggestion.memeId,
      });
    }

    return {
      message: `"${suggestion.tagName}" etiketi onaylandı ve meme'e başarıyla eklendi`,
    };
  }

  async rejectSuggestedTag(suggestionId: string, adminUserId?: string) {
    const suggestion = await this.prisma.suggestedTag.findUnique({
      where: { id: suggestionId },
    });

    if (!suggestion) {
      throw new NotFoundException('Etiket önerisi bulunamadı');
    }

    this.lockService.assertCanActOnMeme(suggestion.memeId, adminUserId);

    if (suggestion.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Bu etiket önerisi zaten işlenmiş');
    }

    await this.prisma.suggestedTag.update({
      where: { id: suggestionId },
      data: {
        status: RequestStatus.REJECTED,
        ...(adminUserId ? { reviewedById: adminUserId } : {}),
      },
    });

    if (adminUserId) {
      this.lockService.releaseLock(suggestion.memeId, adminUserId);
    }

    return { message: 'Etiket önerisi reddedildi' };
  }

  // ==================== REPORTS ====================

  async getReports(status?: ReportStatus) {
    const reports = await this.prisma.report.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        meme: {
          select: {
            id: true,
            title: true,
            mediaUrl: true,
            thumbnailUrl: true,
            mediaType: true,
            status: true,
            tags: {
              include: {
                tag: { select: { name: true } },
              },
            },
          },
        },
        reporter: {
          select: {
            id: true,
            username: true,
            fullName: true,
          },
        },
      },
    });

    return reports.map((r) => ({
      ...r,
      lockedBy: this.lockService.getLock(r.memeId),
      meme: {
        id: r.meme.id,
        title: r.meme.title,
        mediaUrl: r.meme.mediaUrl,
        thumbnailUrl: r.meme.thumbnailUrl,
        mediaType: r.meme.mediaType,
        status: r.meme.status,
        tags: r.meme.tags?.map((t) => t.tag.name) || [],
      },
    }));
  }

  async updateReportStatus(
    reportId: string,
    status: ReportStatus,
    dismissReason?: string,
    adminUserId?: string,
  ) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: { meme: { select: { title: true } } },
    });

    if (!report) {
      throw new NotFoundException('Şikayet bulunamadı');
    }

    this.lockService.assertCanActOnMeme(report.memeId, adminUserId);

    const updatedDescription = dismissReason
      ? `${report.description ? report.description + ' | ' : ''}[Geçersiz Sayılma Sebebi: ${dismissReason}]`
      : report.description;

    const updated = await this.prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        description: updatedDescription,
        ...(adminUserId ? { reviewedById: adminUserId } : {}),
      },
    });

    if (adminUserId) {
      this.lockService.releaseLock(report.memeId, adminUserId);
    }

    if (report.reporterId && report.reporterId !== adminUserId) {
      const memeTitle = report.meme?.title || 'Meme';
      if (status === ReportStatus.RESOLVED) {
        void this.pushNotifications.createAndPushNotification({
          userId: report.reporterId,
          type: 'system',
          title: 'Şikayetin İncelendi ve Çözüldü ✅',
          message: `"${memeTitle}" için gönderdiğin şikayet ("${report.reason}") moderatör ekibi tarafından incelenip çözüldü.`,
          targetType: 'meme',
          targetId: report.memeId,
        });
      } else if (status === ReportStatus.DISMISSED) {
        const cleanDismiss = dismissReason?.trim();
        void this.pushNotifications.createAndPushNotification({
          userId: report.reporterId,
          type: 'system',
          title: 'Şikayetin İncelendi',
          message: cleanDismiss
            ? `"${memeTitle}" için gönderdiğin şikayet incelendi ve geçersiz sayıldı. Sebep: ${cleanDismiss}`
            : `"${memeTitle}" için gönderdiğin şikayet incelendi ve geçersiz sayıldı.`,
          targetType: 'meme',
          targetId: report.memeId,
        });
      }
    }

    return {
      message: `Şikayet durumu "${status}" olarak güncellendi`,
      report: updated,
    };
  }

  async removeReportedMeme(reportId: string, adminUserId?: string) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: { meme: true },
    });

    if (!report) {
      throw new NotFoundException('Şikayet bulunamadı');
    }

    this.lockService.assertCanActOnMeme(report.memeId, adminUserId);

    await this.prisma.$transaction(async (tx) => {
      await tx.meme.update({
        where: { id: report.memeId },
        data: { status: MemeStatus.DELETED },
      });

      const updatedDescription = `${report.description ? report.description + ' | ' : ''}[Aksiyon: Meme yayından kaldırıldı]`;
      await tx.report.update({
        where: { id: reportId },
        data: {
          status: ReportStatus.RESOLVED,
          description: updatedDescription,
          ...(adminUserId ? { reviewedById: adminUserId } : {}),
        },
      });

      await tx.report.updateMany({
        where: {
          memeId: report.memeId,
          status: ReportStatus.PENDING,
          id: { not: reportId },
        },
        data: {
          status: ReportStatus.RESOLVED,
          ...(adminUserId ? { reviewedById: adminUserId } : {}),
        },
      });

      if (report.meme?.uploaderId) {
        await tx.notification.create({
          data: {
            userId: report.meme.uploaderId,
            type: 'meme_rejected',
            title: 'Meme’in Yayından Kaldırıldı',
            message: `"${report.meme.title}" başlıklı meme’in topluluk raporu ("${report.reason}") incelemesi sonucunda yayından kaldırıldı.`,
            targetType: 'meme',
            targetId: report.memeId,
          },
        });
      }
    });

    if (adminUserId) {
      this.lockService.releaseLock(report.memeId, adminUserId);
    }

    if (report.meme?.uploaderId) {
      void this.pushNotifications.sendPushToUser(report.meme.uploaderId, {
        title: 'Meme’in Yayından Kaldırıldı',
        body: `"${report.meme.title}" başlıklı meme’in topluluk raporu ("${report.reason}") incelemesi sonucunda yayından kaldırıldı.`,
        data: { type: 'meme_rejected', targetType: 'meme', targetId: report.memeId },
      });
    }

    if (report.reporterId && report.reporterId !== adminUserId) {
      void this.pushNotifications.createAndPushNotification({
        userId: report.reporterId,
        type: 'system',
        title: 'Raporladığın Meme Kaldırıldı ✅',
        message: `"${report.meme.title}" için gönderdiğin şikayet ("${report.reason}") onaylandı ve meme yayından kaldırıldı. Katkın için teşekkürler!`,
        targetType: 'meme',
        targetId: report.memeId,
      });
    }

    return {
      message: 'Meme yayından kaldırıldı ve şikayet çözüldü olarak kapatıldı.',
    };
  }

  async banReportedUser(reportId: string, adminUserId?: string) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: {
        meme: {
          include: {
            uploader: {
              select: { id: true, role: true, username: true },
            },
          },
        },
      },
    });

    if (!report) {
      throw new NotFoundException('Şikayet bulunamadı');
    }

    this.lockService.assertCanActOnMeme(report.memeId, adminUserId);

    const uploader = report.meme?.uploader;
    if (uploader && (uploader.role === Role.ADMIN || uploader.role === Role.CEO)) {
      throw new ForbiddenException('Yönetici hesapları bu işlemle yasaklanamaz');
    }

    await this.prisma.$transaction(async (tx) => {
      if (uploader?.id) {
        await tx.user.update({
          where: { id: uploader.id },
          data: {
            isActive: false,
            refreshTokenHash: null,
            activeSessionId: null,
          },
        });
      }

      if (report.memeId) {
        await tx.meme.update({
          where: { id: report.memeId },
          data: { status: MemeStatus.DELETED },
        });
      }

      const updatedDescription = `${report.description ? report.description + ' | ' : ''}[Aksiyon: Kullanıcı yasaklandı ve meme yayından kaldırıldı]`;
      await tx.report.update({
        where: { id: reportId },
        data: {
          status: ReportStatus.RESOLVED,
          description: updatedDescription,
          ...(adminUserId ? { reviewedById: adminUserId } : {}),
        },
      });

      await tx.report.updateMany({
        where: {
          memeId: report.memeId,
          status: ReportStatus.PENDING,
          id: { not: reportId },
        },
        data: {
          status: ReportStatus.RESOLVED,
          ...(adminUserId ? { reviewedById: adminUserId } : {}),
        },
      });
    });

    if (adminUserId) {
      this.lockService.releaseLock(report.memeId, adminUserId);
    }

    if (report.reporterId && report.reporterId !== adminUserId) {
      void this.pushNotifications.createAndPushNotification({
        userId: report.reporterId,
        type: 'system',
        title: 'Şikayetin Sonuçlandı ✅',
        message: `"${report.meme?.title || 'Meme'}" için gönderdiğin şikayet incelendi; içerik kaldırıldı ve gerekli işlem uygulandı.`,
        targetType: 'meme',
        targetId: report.memeId,
      });
    }

    return {
      message: 'Kullanıcı yasaklandı ve şikayet edilen içerik yayından kaldırıldı.',
    };
  }

  // ==================== EDIT & DELETE MEME (ADMIN) ====================

  async updateMeme(
    memeId: string,
    dto: { title?: string; tags?: string[] },
    adminUserId?: string,
  ) {
    this.lockService.assertCanActOnMeme(memeId, adminUserId);
    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
      include: { tags: { include: { tag: true } } },
    });

    if (!meme) {
      throw new NotFoundException('Meme bulunamadı');
    }

    const existingTagSet = new Set(
      meme.tags.map((t) => t.tag.name.trim().toLowerCase()),
    );
    const nextTitle = dto.title?.trim() || '';
    const titleChanged = Boolean(nextTitle && nextTitle !== meme.title);
    const newlyAddedTags: string[] = [];

    if (titleChanged) {
      await this.prisma.meme.update({
        where: { id: memeId },
        data: { title: nextTitle },
      });
    }

    if (dto.tags && Array.isArray(dto.tags)) {
      await this.prisma.memeTag.deleteMany({
        where: { memeId },
      });

      const uniqueCleanTags = Array.from(
        new Set(
          dto.tags
            .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
            .filter(Boolean),
        ),
      );

      for (const clean of uniqueCleanTags) {
        if (!existingTagSet.has(clean)) {
          newlyAddedTags.push(clean);
        }
        const tag = await this.prisma.tag.upsert({
          where: { name: clean },
          create: { name: clean },
          update: {},
        });
        await this.prisma.memeTag.create({
          data: {
            memeId,
            tagId: tag.id,
          },
        });
      }
    }

    if (adminUserId) {
      if (newlyAddedTags.length > 0) {
        await Promise.all(
          newlyAddedTags.map((tagName) =>
            this.prisma.suggestedTag.create({
              data: {
                memeId,
                userId: adminUserId,
                reviewedById: adminUserId,
                tagName,
                status: RequestStatus.APPROVED,
              },
            }),
          ),
        );
      } else if (titleChanged) {
        await this.prisma.suggestedTag.create({
          data: {
            memeId,
            userId: adminUserId,
            reviewedById: adminUserId,
            tagName: `✏️ Başlık: ${nextTitle.slice(0, 36)}`,
            status: RequestStatus.APPROVED,
          },
        });
      }
    }

    if (adminUserId) {
      this.lockService.releaseLock(memeId, adminUserId);
    }

    return this.prisma.meme.findUnique({
      where: { id: memeId },
      include: {
        tags: { include: { tag: true } },
        uploader: {
          select: { id: true, username: true, fullName: true },
        },
      },
    });
  }

  async deleteMemeDirectly(
    memeId: string,
    dto: { reason: string; note?: string },
    adminUserId: string,
  ) {
    this.lockService.assertCanActOnMeme(memeId, adminUserId);
    const cleanReason = (dto?.reason || '').trim();
    if (!cleanReason) {
      throw new BadRequestException('Silme sebebi seçilmesi zorunludur');
    }

    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
      select: { id: true, title: true, uploaderId: true, status: true },
    });

    if (!meme || meme.status === MemeStatus.DELETED) {
      throw new NotFoundException('Meme bulunamadı veya zaten silinmiş');
    }

    const rawModeratorNote = (dto?.note || '').trim();
    const cleanNote =
      rawModeratorNote || 'Yönetici tarafından doğrudan silindi';

    await this.prisma.$transaction(async (tx) => {
      await tx.meme.update({
        where: { id: memeId },
        data: { status: MemeStatus.DELETED },
      });

      await tx.memeDeleteRequest.create({
        data: {
          memeId,
          userId: adminUserId,
          reviewedById: adminUserId,
          reason: cleanReason,
          note: cleanNote,
          status: RequestStatus.APPROVED,
        },
      });

      await tx.memeDeleteRequest.updateMany({
        where: { memeId, status: RequestStatus.PENDING },
        data: {
          status: RequestStatus.APPROVED,
          reviewedById: adminUserId,
        },
      });

      await tx.report.updateMany({
        where: { memeId, status: ReportStatus.PENDING },
        data: {
          status: ReportStatus.RESOLVED,
          reviewedById: adminUserId,
        },
      });

      if (meme.uploaderId && meme.uploaderId !== adminUserId) {
        const isOtherReason =
          cleanReason.toLocaleLowerCase('tr-TR') === 'diğer' ||
          cleanReason.toLowerCase() === 'diger';
        const notificationReason =
          isOtherReason && rawModeratorNote
            ? `${cleanReason} — Not: ${rawModeratorNote}`
            : cleanReason;

        await tx.notification.create({
          data: {
            userId: meme.uploaderId,
            type: 'meme_removed',
            title: 'Meme Yayından Kaldırıldı',
            message: `"${meme.title}" başlıklı meme yönetici tarafından kaldırıldı. Sebep: ${notificationReason}`,
          },
        });
      }
    });

    this.lockService.releaseLock(memeId, adminUserId);

    if (meme.uploaderId && meme.uploaderId !== adminUserId) {
      const isOtherReason =
        cleanReason.toLocaleLowerCase('tr-TR') === 'diğer' ||
        cleanReason.toLowerCase() === 'diger';
      const notificationReason =
        isOtherReason && rawModeratorNote
          ? `${cleanReason} — Not: ${rawModeratorNote}`
          : cleanReason;
      void this.pushNotifications.sendPushToUser(meme.uploaderId, {
        title: 'Meme Yayından Kaldırıldı',
        body: `"${meme.title}" başlıklı meme yönetici tarafından kaldırıldı. Sebep: ${notificationReason}`,
        data: { type: 'meme_removed', targetType: 'meme', targetId: memeId },
      });
    }

    return {
      message: 'Meme yayından kaldırıldı ve yönetici geçmişine kaydedildi.',
    };
  }

  // ==================== ADMIN STATS ====================

  async getStats(userRole: Role = Role.CEO, rawPermissions?: unknown) {
    const perms = resolveAdminPermissions(userRole, rawPermissions);
    const [
      totalUsers,
      totalMemes,
      pendingUploadRequests,
      pendingDeleteRequests,
      pendingSuggestedTags,
      pendingReports,
    ] = await Promise.all([
      this.prisma.user.count({ where: { isActive: true } }),
      this.prisma.meme.count({ where: { status: MemeStatus.ACTIVE } }),
      perms.manageUploads
        ? this.prisma.meme.count({ where: { status: MemeStatus.PENDING } })
        : Promise.resolve(0),
      perms.manageDeletes
        ? this.prisma.memeDeleteRequest.count({
            where: { status: RequestStatus.PENDING },
          })
        : Promise.resolve(0),
      perms.manageTags
        ? this.prisma.suggestedTag.count({
            where: { status: RequestStatus.PENDING },
          })
        : Promise.resolve(0),
      perms.manageReports
        ? this.prisma.report.count({
            where: { status: ReportStatus.PENDING },
          })
        : Promise.resolve(0),
    ]);

    return {
      totalUsers,
      totalActiveMemes: totalMemes,
      pendingQueues: {
        uploadRequests: pendingUploadRequests,
        deleteRequests: pendingDeleteRequests,
        suggestedTags: pendingSuggestedTags,
        reports: pendingReports,
      },
    };
  }

  // ==================== ADMIN HISTORY ====================

  async getHistory(
    adminUserId: string,
    userRole: Role = Role.CEO,
    rawPermissions?: unknown,
  ) {
    const perms = resolveAdminPermissions(userRole, rawPermissions);
    const [deletedMemes, addedTags, reportsHistory, approvedMemes] = await Promise.all([
      perms.manageDeletes
        ? this.prisma.memeDeleteRequest.findMany({
        where: {
          status: RequestStatus.APPROVED,
          reviewedById: adminUserId,
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          meme: {
            select: {
              id: true,
              title: true,
              mediaUrl: true,
              thumbnailUrl: true,
              status: true,
            },
          },
          user: {
            select: {
              id: true,
              username: true,
              fullName: true,
            },
          },
        },
      })
        : Promise.resolve([]),
      perms.manageTags
        ? this.prisma.suggestedTag.findMany({
        where: {
          status: { in: [RequestStatus.APPROVED, RequestStatus.REJECTED] },
          reviewedById: adminUserId,
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          meme: {
            select: {
              id: true,
              title: true,
              mediaUrl: true,
              thumbnailUrl: true,
            },
          },
          user: {
            select: {
              id: true,
              username: true,
              fullName: true,
            },
          },
        },
      })
        : Promise.resolve([]),
      perms.manageReports
        ? this.prisma.report.findMany({
        where: {
          status: { in: [ReportStatus.RESOLVED, ReportStatus.DISMISSED] },
          reviewedById: adminUserId,
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          meme: {
            select: {
              id: true,
              title: true,
              mediaUrl: true,
              thumbnailUrl: true,
            },
          },
          reporter: {
            select: {
              id: true,
              username: true,
              fullName: true,
            },
          },
        },
      })
        : Promise.resolve([]),
      perms.manageUploads
        ? this.prisma.meme.findMany({
        where: {
          status: MemeStatus.ACTIVE,
          approvedById: adminUserId,
        },
        orderBy: { updatedAt: 'desc' },
        take: 15,
        include: {
          uploader: {
            select: {
              id: true,
              username: true,
              fullName: true,
            },
          },
          tags: {
            include: { tag: true },
          },
        },
      })
        : Promise.resolve([]),
    ]);

    return {
      deletedMemes,
      addedTags,
      reportsHistory,
      approvedMemes: approvedMemes.map((m) => ({
        id: m.id,
        title: m.title,
        mediaUrl: m.mediaUrl,
        thumbnailUrl: m.thumbnailUrl || null,
        uploader: m.uploader,
        approvedAt: m.updatedAt,
        tags: m.tags.map((t) => t.tag.name),
      })),
    };
  }

  // ==================== CEO: ADMIN ACCOUNT MANAGEMENT ====================

  async getAdminAccounts() {
    const accounts = await this.prisma.user.findMany({
      where: {
        isActive: true,
        role: { in: [Role.ADMIN, Role.CEO] },
      },
      orderBy: [{ role: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        avatarEmoji: true,
        avatarBg: true,
        role: true,
        adminPermissions: true,
        createdAt: true,
      },
    });

    return accounts.map((acc) => ({
      ...acc,
      adminPermissions: resolveAdminPermissions(acc.role, acc.adminPermissions),
    }));
  }

  async createAdminAccount(dto: CreateAdminDto) {
    const cleanEmail = dto.email.toLowerCase().trim();
    const cleanUsername = dto.username.replace(/^@+/, '').toLowerCase().trim();

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, { username: cleanUsername }],
      },
      select: { email: true, username: true },
    });

    if (existing) {
      if (existing.email === cleanEmail) {
        throw new ConflictException('Bu e-posta adresi zaten kayıtlı');
      }
      throw new ConflictException('Bu kullanıcı adı zaten kullanımda');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const created = await this.prisma.user.create({
      data: {
        email: cleanEmail,
        username: cleanUsername,
        passwordHash,
        fullName: dto.fullName.trim(),
        bio: 'Sistem yöneticisi ve moderasyon sorumlusu 🛡️',
        avatarEmoji: dto.avatarEmoji || '🛡️',
        avatarBg: dto.avatarBg || '#EC4899',
        role: Role.ADMIN,
        adminPermissions: DEFAULT_ADMIN_PERMISSIONS as any,
      },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        avatarEmoji: true,
        avatarBg: true,
        role: true,
        adminPermissions: true,
        createdAt: true,
      },
    });

    return {
      ...created,
      adminPermissions: resolveAdminPermissions(
        created.role,
        created.adminPermissions,
      ),
    };
  }

  async updateAdminPermissions(
    adminId: string,
    dto: UpdateAdminPermissionsDto,
  ) {
    const target = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        role: true,
        isActive: true,
        adminPermissions: true,
      },
    });

    if (!target || !target.isActive) {
      throw new NotFoundException('Yönetici hesabı bulunamadı');
    }

    if (target.role !== Role.ADMIN) {
      throw new ForbiddenException(
        'Yalnızca ADMIN rolündeki hesapların yetkileri düzenlenebilir',
      );
    }

    const currentPerms = resolveAdminPermissions(
      target.role,
      target.adminPermissions,
    );
    const nextPerms = {
      manageUploads:
        dto.manageUploads !== undefined
          ? dto.manageUploads
          : currentPerms.manageUploads,
      manageDeletes:
        dto.manageDeletes !== undefined
          ? dto.manageDeletes
          : currentPerms.manageDeletes,
      manageTags:
        dto.manageTags !== undefined ? dto.manageTags : currentPerms.manageTags,
      manageReports:
        dto.manageReports !== undefined
          ? dto.manageReports
          : currentPerms.manageReports,
    };

    const updated = await this.prisma.user.update({
      where: { id: adminId },
      data: {
        adminPermissions: nextPerms as any,
      },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        avatarEmoji: true,
        avatarBg: true,
        role: true,
        adminPermissions: true,
        createdAt: true,
      },
    });

    return {
      ...updated,
      adminPermissions: resolveAdminPermissions(
        updated.role,
        updated.adminPermissions,
      ),
    };
  }
}
