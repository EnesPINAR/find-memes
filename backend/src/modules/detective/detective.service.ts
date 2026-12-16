import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { DetectiveRequestStatus, MemeStatus, Role } from '@prisma/client';

function normalizeMediaKey(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  const uploadsMatch = trimmed.match(/(\/uploads\/.+)$/i);
  return uploadsMatch ? uploadsMatch[1].toLowerCase() : trimmed;
}
import { PrismaService } from '../../common/prisma/prisma.service';
import { PushNotificationsService } from '../../common/notifications/push-notifications.service';
import { CreateDetectiveRequestDto } from './dto/create-detective-request.dto';
import { CreateDetectiveSuggestionDto } from './dto/create-detective-suggestion.dto';
import { assertCleanContent } from '../../common/utils/content-filter';

function formatRelativeTimeTr(date: Date): string {
  const diffMs = Math.max(0, Date.now() - date.getTime());
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Az önce';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} dk önce`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} saat önce`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} gün önce`;
  return date.toLocaleDateString('tr-TR');
}

@Injectable()
export class DetectiveService {
  constructor(
    private prisma: PrismaService,
    private pushNotifications: PushNotificationsService,
  ) {}

  private getRequestInclude() {
    return {
      user: {
        select: {
          id: true,
          username: true,
          fullName: true,
          avatarEmoji: true,
          avatarBg: true,
          isActive: true,
        },
      },
      suggestions: {
        where: { user: { isActive: true } },
        orderBy: { createdAt: 'desc' as const },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              fullName: true,
              avatarEmoji: true,
              avatarBg: true,
              role: true,
            },
          },
          upvotes: {
            select: { userId: true },
          },
          addedMeme: {
            select: { id: true, status: true },
          },
        },
      },
    };
  }

  private async buildMediaStatusMap(): Promise<
    Map<string, { status: 'APPROVED' | 'PENDING'; memeId: string }>
  > {
    const memes = await this.prisma.meme.findMany({
      where: { status: { in: [MemeStatus.ACTIVE, MemeStatus.PENDING] } },
      select: { id: true, mediaUrl: true, status: true },
    });

    const map = new Map<string, { status: 'APPROVED' | 'PENDING'; memeId: string }>();
    for (const m of memes) {
      const key = normalizeMediaKey(m.mediaUrl);
      if (!key) continue;
      if (m.status === MemeStatus.ACTIVE) {
        map.set(key, { status: 'APPROVED', memeId: m.id });
      } else if (m.status === MemeStatus.PENDING && map.get(key)?.status !== 'APPROVED') {
        map.set(key, { status: 'PENDING', memeId: m.id });
      }
    }
    return map;
  }

  private formatRequest(
    req: any,
    currentUserId?: string,
    mediaStatusMap?: Map<string, { status: 'APPROVED' | 'PENDING'; memeId: string }>,
  ) {
    const formattedSuggestions = (req.suggestions || []).map((s: any) => {
      let addedMemeStatus: 'NONE' | 'PENDING' | 'APPROVED' = 'NONE';
      let addedMemeId: string | undefined = s.addedMeme?.id;
      if (s.addedMeme?.status === MemeStatus.ACTIVE) {
        addedMemeStatus = 'APPROVED';
      } else if (s.addedMeme?.status === MemeStatus.PENDING) {
        addedMemeStatus = 'PENDING';
      } else if (mediaStatusMap) {
        const mapped = mediaStatusMap.get(normalizeMediaKey(s.memeUrl));
        if (mapped) {
          addedMemeStatus = mapped.status;
          addedMemeId = mapped.memeId;
        }
      }

      return {
        id: s.id,
        requestId: s.requestId,
        userId: s.userId,
        userName: s.user?.username || s.user?.fullName || 'Yardımsever Üye',
        userAvatar: s.user?.avatarEmoji || '🐹',
        userAvatarBg: s.user?.avatarBg || '#FFE600',
        userBadge:
          s.user?.role === Role.CEO
            ? 'CEO'
            : s.user?.role === Role.ADMIN
            ? 'Moderatör'
            : 'Meme Arayıcısı',
        memeUrl: s.memeUrl,
        memeTitle: s.memeTitle || 'Önerilen Meme',
        comment: s.comment || '',
        createdAt: formatRelativeTimeTr(new Date(s.createdAt)),
        upvotes: Array.isArray(s.upvotes) ? s.upvotes.length : 0,
        hasUpvoted: currentUserId
          ? (s.upvotes || []).some((u: any) => u.userId === currentUserId)
          : false,
        isCorrect: Boolean(s.isCorrect),
        addedToSystem: addedMemeStatus === 'APPROVED',
        addedMemeStatus,
        addedMemeId,
      };
    });

    const pinned = formattedSuggestions.find(
      (s: any) => s.id === req.correctSuggestionId,
    );
    const reqStatus: 'NONE' | 'PENDING' | 'APPROVED' = pinned
      ? pinned.addedMemeStatus
      : 'NONE';

    return {
      id: req.id,
      userId: req.userId,
      userName: req.user?.username || req.user?.fullName || 'İsimsiz Dedektif',
      userAvatar: req.user?.avatarEmoji || '🐹',
      userAvatarBg: req.user?.avatarBg || '#FFE600',
      title: req.title,
      description: req.description,
      createdAt: formatRelativeTimeTr(new Date(req.createdAt)),
      status: req.status,
      correctSuggestionId: req.correctSuggestionId || undefined,
      addedToSystem: reqStatus === 'APPROVED',
      addedMemeStatus: reqStatus,
      addedMemeId: pinned?.addedMemeId,
      suggestions: formattedSuggestions,
    };
  }

  async getRequests(currentUserId?: string) {
    const [rows, mediaStatusMap] = await Promise.all([
      this.prisma.detectiveRequest.findMany({
        where: { user: { isActive: true } },
        orderBy: { createdAt: 'desc' },
        include: this.getRequestInclude(),
      }),
      this.buildMediaStatusMap(),
    ]);

    return rows.map((r) => this.formatRequest(r, currentUserId, mediaStatusMap));
  }

  async createRequest(userId: string, dto: CreateDetectiveRequestDto) {
    assertCleanContent([dto.title, dto.description]);

    const created = await this.prisma.detectiveRequest.create({
      data: {
        userId,
        title: dto.title.trim(),
        description: dto.description.trim(),
      },
      include: this.getRequestInclude(),
    });

    return this.formatRequest(created, userId);
  }

  async addSuggestion(
    requestId: string,
    userId: string,
    dto: CreateDetectiveSuggestionDto,
  ) {
    assertCleanContent([dto.memeTitle, dto.comment]);

    const request = await this.prisma.detectiveRequest.findUnique({
      where: { id: requestId },
    });
    if (!request) {
      throw new NotFoundException('İstek bulunamadı');
    }

    const sug = await this.prisma.detectiveSuggestion.create({
      data: {
        requestId,
        userId,
        memeUrl: dto.memeUrl.trim(),
        memeTitle: dto.memeTitle?.trim() || 'Önerilen Meme',
        comment: dto.comment?.trim() || '',
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarEmoji: true,
            avatarBg: true,
            role: true,
          },
        },
        upvotes: {
          select: { userId: true },
        },
      },
    });

    const suggesterName =
      sug.user?.username || sug.user?.fullName || 'Bir kullanıcı';

    if (request.userId !== userId) {
      const notifTitle = 'Dedektif İsteğine Yeni Öneri! 🕵️‍♂️';
      const notifBody = `${suggesterName}, "${request.title}" isteğin için bir meme önerdi!`;
      await this.prisma.notification.create({
        data: {
          userId: request.userId,
          type: 'meme_approved',
          title: notifTitle,
          message: notifBody,
          targetType: 'detective_request',
          targetId: requestId,
        },
      });
      void this.pushNotifications.sendPushToUser(request.userId, {
        title: notifTitle,
        body: notifBody,
        data: {
          type: 'meme_approved',
          targetType: 'detective_request',
          targetId: requestId,
        },
      });
    }

    return {
      id: sug.id,
      requestId: sug.requestId,
      userId: sug.userId,
      userName: sug.user?.username || sug.user?.fullName || 'Yardımsever Üye',
      userAvatar: sug.user?.avatarEmoji || '🐹',
      userAvatarBg: sug.user?.avatarBg || '#FFE600',
      userBadge:
        sug.user?.role === Role.CEO
          ? 'CEO'
          : sug.user?.role === Role.ADMIN
          ? 'Moderatör'
          : 'Meme Arayıcısı',
      memeUrl: sug.memeUrl,
      memeTitle: sug.memeTitle || 'Önerilen Meme',
      comment: sug.comment || '',
      createdAt: formatRelativeTimeTr(new Date(sug.createdAt)),
      upvotes: 0,
      hasUpvoted: false,
      isCorrect: false,
    };
  }

  async markAsCorrect(
    requestId: string,
    suggestionId: string,
    userId: string,
    userRole: Role,
  ) {
    const request = await this.prisma.detectiveRequest.findUnique({
      where: { id: requestId },
    });
    if (!request) {
      throw new NotFoundException('İstek bulunamadı');
    }

    if (request.userId !== userId && userRole !== Role.ADMIN && userRole !== Role.CEO) {
      throw new ForbiddenException('Yalnızca istek sahibi veya yönetici çözüm seçebilir');
    }

    const suggestion = await this.prisma.detectiveSuggestion.findFirst({
      where: { id: suggestionId, requestId },
      include: { addedMeme: { select: { status: true } } },
    });
    if (!suggestion) {
      throw new NotFoundException('Öneri bulunamadı');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (request.addedToSystem && request.correctSuggestionId) {
        await tx.detectiveSuggestion.update({
          where: { id: request.correctSuggestionId },
          data: { addedToSystem: true },
        });
      }

      await tx.detectiveSuggestion.updateMany({
        where: { requestId },
        data: { isCorrect: false },
      });

      await tx.detectiveSuggestion.update({
        where: { id: suggestionId },
        data: { isCorrect: true },
      });

      return tx.detectiveRequest.update({
        where: { id: requestId },
        data: {
          status: DetectiveRequestStatus.SOLVED,
          correctSuggestionId: suggestionId,
          addedToSystem: Boolean(
            suggestion.addedToSystem || suggestion.addedMeme?.status === 'ACTIVE',
          ),
        },
        include: this.getRequestInclude(),
      });
    });

    if (suggestion.userId !== userId) {
      const notifTitle = 'Önerin Doğru Çözüm Seçildi! 🏆';
      const notifBody = `"${request.title}" isteği için yaptığın öneri doğru meme olarak işaretlendi.`;
      await this.prisma.notification.create({
        data: {
          userId: suggestion.userId,
          type: 'rating',
          title: notifTitle,
          message: notifBody,
          targetType: 'detective_request',
          targetId: requestId,
        },
      });
      void this.pushNotifications.sendPushToUser(suggestion.userId, {
        title: notifTitle,
        body: notifBody,
        data: {
          type: 'rating',
          targetType: 'detective_request',
          targetId: requestId,
        },
      });
    }

    const mediaStatusMap = await this.buildMediaStatusMap();
    return this.formatRequest(updated, userId, mediaStatusMap);
  }

  async unmarkCorrect(requestId: string, userId: string, userRole: Role) {
    const request = await this.prisma.detectiveRequest.findUnique({
      where: { id: requestId },
    });
    if (!request) {
      throw new NotFoundException('İstek bulunamadı');
    }

    if (request.userId !== userId && userRole !== Role.ADMIN && userRole !== Role.CEO) {
      throw new ForbiddenException('Yalnızca istek sahibi veya yönetici çözümü kaldırabilir');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (request.addedToSystem && request.correctSuggestionId) {
        await tx.detectiveSuggestion.update({
          where: { id: request.correctSuggestionId },
          data: { addedToSystem: true },
        });
      }

      await tx.detectiveSuggestion.updateMany({
        where: { requestId },
        data: { isCorrect: false },
      });

      return tx.detectiveRequest.update({
        where: { id: requestId },
        data: {
          status: DetectiveRequestStatus.OPEN,
          correctSuggestionId: null,
          addedToSystem: false,
        },
        include: this.getRequestInclude(),
      });
    });

    const mediaStatusMap = await this.buildMediaStatusMap();
    return this.formatRequest(updated, userId, mediaStatusMap);
  }

  async toggleUpvote(requestId: string, suggestionId: string, userId: string) {
    const suggestion = await this.prisma.detectiveSuggestion.findFirst({
      where: { id: suggestionId, requestId },
    });
    if (!suggestion) {
      throw new NotFoundException('Öneri bulunamadı');
    }

    const existing = await this.prisma.detectiveSuggestionUpvote.findUnique({
      where: {
        suggestionId_userId: { suggestionId, userId },
      },
    });

    let hasUpvoted = false;
    if (existing) {
      await this.prisma.detectiveSuggestionUpvote.delete({
        where: {
          suggestionId_userId: { suggestionId, userId },
        },
      });
      hasUpvoted = false;
    } else {
      await this.prisma.detectiveSuggestionUpvote.create({
        data: { suggestionId, userId },
      });
      hasUpvoted = true;
    }

    const upvotes = await this.prisma.detectiveSuggestionUpvote.count({
      where: { suggestionId },
    });

    return { upvotes, hasUpvoted };
  }

  async markAddedToSystem(requestId: string, userId?: string) {
    const request = await this.prisma.detectiveRequest.findUnique({
      where: { id: requestId },
    });
    if (!request) {
      throw new NotFoundException('İstek bulunamadı');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (request.correctSuggestionId) {
        await tx.detectiveSuggestion.update({
          where: { id: request.correctSuggestionId },
          data: { addedToSystem: true },
        });
      }

      return tx.detectiveRequest.update({
        where: { id: requestId },
        data: { addedToSystem: true },
        include: this.getRequestInclude(),
      });
    });

    const mediaStatusMap = await this.buildMediaStatusMap();
    return this.formatRequest(updated, userId, mediaStatusMap);
  }

  async deleteRequest(requestId: string, userId: string) {
    const request = await this.prisma.detectiveRequest.findUnique({
      where: { id: requestId },
      include: {
        suggestions: { select: { id: true } },
      },
    });
    if (!request) {
      throw new NotFoundException('İstek bulunamadı');
    }
    if (request.userId !== userId) {
      throw new ForbiddenException('Yalnızca gönderi sahibi bu isteği silebilir');
    }

    const suggestionIds = request.suggestions.map((s) => s.id);

    await this.prisma.$transaction(async (tx) => {
      if (suggestionIds.length > 0) {
        await tx.meme.updateMany({
          where: { detectiveSuggestionId: { in: suggestionIds } },
          data: { detectiveSuggestionId: null },
        });
      }

      await tx.notification.deleteMany({
        where: {
          targetType: 'detective_request',
          targetId: requestId,
        },
      });

      await tx.detectiveRequest.delete({
        where: { id: requestId },
      });
    });

    return { message: 'Dedektif gönderisi silindi' };
  }
}
