import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { DetectiveRequestStatus, Role } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateDetectiveRequestDto } from './dto/create-detective-request.dto';
import { CreateDetectiveSuggestionDto } from './dto/create-detective-suggestion.dto';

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
  constructor(private prisma: PrismaService) {}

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
        },
      },
    };
  }

  private formatRequest(req: any, currentUserId?: string) {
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
      addedToSystem: Boolean(req.addedToSystem),
      suggestions: (req.suggestions || []).map((s: any) => ({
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
      })),
    };
  }

  async getRequests(currentUserId?: string) {
    const rows = await this.prisma.detectiveRequest.findMany({
      where: { user: { isActive: true } },
      orderBy: { createdAt: 'desc' },
      include: this.getRequestInclude(),
    });

    return rows.map((r) => this.formatRequest(r, currentUserId));
  }

  async createRequest(userId: string, dto: CreateDetectiveRequestDto) {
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
      await this.prisma.notification.create({
        data: {
          userId: request.userId,
          type: 'meme_approved',
          title: 'Dedektif İsteğine Yeni Öneri! 🕵️‍♂️',
          message: `${suggesterName}, "${request.title}" isteğin için bir meme önerdi!`,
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
    });
    if (!suggestion) {
      throw new NotFoundException('Öneri bulunamadı');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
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
        },
        include: this.getRequestInclude(),
      });
    });

    if (suggestion.userId !== userId) {
      await this.prisma.notification.create({
        data: {
          userId: suggestion.userId,
          type: 'rating',
          title: 'Önerin Doğru Çözüm Seçildi! 🏆',
          message: `"${request.title}" isteği için yaptığın öneri doğru meme olarak işaretlendi.`,
          targetType: 'detective_request',
          targetId: requestId,
        },
      });
    }

    return this.formatRequest(updated, userId);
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

    return this.formatRequest(updated, userId);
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

    const updated = await this.prisma.detectiveRequest.update({
      where: { id: requestId },
      data: { addedToSystem: true },
      include: this.getRequestInclude(),
    });

    return this.formatRequest(updated, userId);
  }
}
