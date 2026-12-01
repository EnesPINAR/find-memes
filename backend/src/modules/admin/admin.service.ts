import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  RequestStatus,
  MemeStatus,
  ReportStatus,
} from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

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
      aspectRatio: m.aspectRatio,
      submittedAt: m.createdAt.toISOString(),
      source: 'direct_upload',
    }));
  }

  async approvePendingMeme(
    memeId: string,
    dto?: { title?: string; tags?: string[]; aspectRatio?: number },
  ) {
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
    });

    return {
      message: 'Meme başarıyla onaylandı ve yayına alındı! 🚀',
    };
  }

  async rejectPendingMeme(memeId: string, reason?: string) {
    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
    });

    if (!meme) {
      throw new NotFoundException('Meme bulunamadı');
    }

    const cleanReason = reason?.trim() || 'Moderasyon kurallarına uygun değil';

    await this.prisma.meme.update({
      where: { id: memeId },
      data: { status: MemeStatus.DELETED },
    });

    if (meme.uploaderId) {
      await this.prisma.notification.create({
        data: {
          userId: meme.uploaderId,
          type: 'meme_rejected',
          title: 'Meme Yükleme İsteğin Reddedildi',
          message: `"${meme.title}" başlıklı meme'in reddedildi. Sebep: ${cleanReason}`,
          targetType: 'meme',
          targetId: meme.id,
        },
      });
    }

    return {
      message: 'Meme yükleme isteği reddedildi ve pasife alındı',
    };
  }

  // ==================== DELETE REQUESTS ====================

  async getDeleteRequests(status: RequestStatus = RequestStatus.PENDING) {
    return this.prisma.memeDeleteRequest.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
      include: {
        meme: {
          select: {
            id: true,
            title: true,
            mediaUrl: true,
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
  }

  async approveDeleteRequest(requestId: string) {
    const request = await this.prisma.memeDeleteRequest.findUnique({
      where: { id: requestId },
      include: { meme: true },
    });

    if (!request) {
      throw new NotFoundException('Silme talebi bulunamadı');
    }

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Bu talep zaten işlenmiş');
    }

    // Process approval
    await this.prisma.$transaction(async (tx) => {
      // 1. Update request status to APPROVED
      await tx.memeDeleteRequest.update({
        where: { id: requestId },
        data: { status: RequestStatus.APPROVED },
      });

      // 2. Mark meme as DELETED (soft-delete: keep media file intact)
      await tx.meme.update({
        where: { id: request.memeId },
        data: { status: MemeStatus.DELETED },
      });
    });

    return {
      message: 'Silme talebi onaylandı, meme pasife alındı ve yayından kaldırıldı',
    };
  }

  async rejectDeleteRequest(requestId: string, note?: string) {
    const request = await this.prisma.memeDeleteRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException('Silme talebi bulunamadı');
    }

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Bu talep zaten işlenmiş');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.memeDeleteRequest.update({
        where: { id: requestId },
        data: {
          status: RequestStatus.REJECTED,
          note: note ? note : request.note,
        },
      });

      // Revert meme status back to ACTIVE
      await tx.meme.update({
        where: { id: request.memeId },
        data: { status: MemeStatus.ACTIVE },
      });
    });

    return {
      message: 'Silme talebi reddedildi, meme aktif duruma geri getirildi',
    };
  }

  // ==================== SUGGESTED TAGS ====================

  async getSuggestedTags(status: RequestStatus = RequestStatus.PENDING) {
    return this.prisma.suggestedTag.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
      include: {
        meme: {
          select: {
            id: true,
            title: true,
            mediaUrl: true,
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
  }

  async approveSuggestedTag(suggestionId: string) {
    const suggestion = await this.prisma.suggestedTag.findUnique({
      where: { id: suggestionId },
    });

    if (!suggestion) {
      throw new NotFoundException('Etiket önerisi bulunamadı');
    }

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
        data: { status: RequestStatus.APPROVED },
      });
    });

    return {
      message: `"${suggestion.tagName}" etiketi onaylandı ve meme'e başarıyla eklendi`,
    };
  }

  async rejectSuggestedTag(suggestionId: string) {
    const suggestion = await this.prisma.suggestedTag.findUnique({
      where: { id: suggestionId },
    });

    if (!suggestion) {
      throw new NotFoundException('Etiket önerisi bulunamadı');
    }

    if (suggestion.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Bu etiket önerisi zaten işlenmiş');
    }

    await this.prisma.suggestedTag.update({
      where: { id: suggestionId },
      data: { status: RequestStatus.REJECTED },
    });

    return { message: 'Etiket önerisi reddedildi' };
  }

  // ==================== REPORTS ====================

  async getReports(status?: ReportStatus) {
    return this.prisma.report.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        meme: {
          select: {
            id: true,
            title: true,
            mediaUrl: true,
            status: true,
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
  }

  async updateReportStatus(
    reportId: string,
    status: ReportStatus,
    dismissReason?: string,
  ) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
    });

    if (!report) {
      throw new NotFoundException('Şikayet bulunamadı');
    }

    const updatedDescription = dismissReason
      ? `${report.description ? report.description + ' | ' : ''}[Geçersiz Sayılma Sebebi: ${dismissReason}]`
      : report.description;

    const updated = await this.prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        description: updatedDescription,
      },
    });

    return {
      message: `Şikayet durumu "${status}" olarak güncellendi`,
      report: updated,
    };
  }

  // ==================== EDIT MEME (ADMIN) ====================

  async updateMeme(memeId: string, dto: { title?: string; tags?: string[] }) {
    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
      include: { tags: { include: { tag: true } } },
    });

    if (!meme) {
      throw new NotFoundException('Meme bulunamadı');
    }

    if (dto.title && dto.title.trim()) {
      await this.prisma.meme.update({
        where: { id: memeId },
        data: { title: dto.title.trim() },
      });
    }

    if (dto.tags && Array.isArray(dto.tags)) {
      await this.prisma.memeTag.deleteMany({
        where: { memeId },
      });

      for (const tagName of dto.tags) {
        const clean = tagName.trim().replace(/^#+/, '').toLowerCase();
        if (!clean) continue;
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

  // ==================== ADMIN STATS ====================

  async getStats() {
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
      this.prisma.meme.count({ where: { status: MemeStatus.PENDING } }),
      this.prisma.memeDeleteRequest.count({
        where: { status: RequestStatus.PENDING },
      }),
      this.prisma.suggestedTag.count({
        where: { status: RequestStatus.PENDING },
      }),
      this.prisma.report.count({
        where: { status: ReportStatus.PENDING },
      }),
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

  async getHistory() {
    const [deletedMemes, addedTags, reportsHistory, approvedMemes] = await Promise.all([
      this.prisma.memeDeleteRequest.findMany({
        where: { status: RequestStatus.APPROVED },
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
      }),
      this.prisma.suggestedTag.findMany({
        where: {
          status: { in: [RequestStatus.APPROVED, RequestStatus.REJECTED] },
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
      }),
      this.prisma.report.findMany({
        where: {
          status: { in: [ReportStatus.RESOLVED, ReportStatus.DISMISSED] },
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
      }),
      this.prisma.meme.findMany({
        where: { status: MemeStatus.ACTIVE },
        orderBy: { createdAt: 'desc' },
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
      }),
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
        approvedAt: m.createdAt,
        tags: m.tags.map((t) => t.tag.name),
      })),
    };
  }
}
