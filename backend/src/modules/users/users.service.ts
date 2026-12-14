import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../common/prisma/prisma.service';
import { MemesService } from '../memes/memes.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { MemeStatus, ReportStatus, RequestStatus, Role } from '@prisma/client';
import { resolveAdminPermissions } from '../../common/constants/admin-permissions';
import { assertCleanContent } from '../../common/utils/content-filter';
import { computeUserBadges, UserBadgeProgress } from './user-badges.util';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private memesService: MemesService,
  ) {}

  private async getUserBadges(userId: string): Promise<UserBadgeProgress[]> {
    const [
      activeUploads,
      approvedReports,
      approvedTags,
      solvedDetective,
      activeRatings,
      savedMemes,
    ] = await Promise.all([
      this.prisma.meme.count({
        where: { uploaderId: userId, status: MemeStatus.ACTIVE },
      }),
      this.prisma.report.count({
        where: { reporterId: userId, status: ReportStatus.RESOLVED },
      }),
      this.prisma.suggestedTag.count({
        where: { userId, status: RequestStatus.APPROVED },
      }),
      this.prisma.detectiveSuggestion.count({
        where: { userId, isCorrect: true },
      }),
      this.prisma.rating.count({
        where: { userId, isActive: true },
      }),
      this.prisma.savedMeme.count({
        where: { userId },
      }),
    ]);

    return computeUserBadges({
      activeUploads,
      approvedReports,
      approvedTags,
      solvedDetective,
      activeRatings,
      savedMemes,
    });
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        bio: true,
        avatarEmoji: true,
        avatarBg: true,
        profileBgPattern: true,
        profileBgThemeId: true,
        role: true,
        adminPermissions: true,
        notificationsEnabled: true,
        createdAt: true,
        _count: {
          select: {
            memes: { where: { status: { not: MemeStatus.DELETED } } },
            ratings: true,
            savedMemes: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const badges = await this.getUserBadges(userId);

    return {
      ...user,
      adminPermissions: resolveAdminPermissions(user.role, user.adminPermissions),
      stats: {
        uploadedCount: user._count.memes,
        starredCount: user._count.ratings,
        savedCount: user._count.savedMemes,
      },
      badges,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    assertCleanContent([dto.fullName, dto.bio, dto.username]);

    let normalizedUsername: string | undefined;
    if (dto.username !== undefined) {
      normalizedUsername = dto.username.replace(/^@+/, '').trim().toLowerCase();
      if (!normalizedUsername || normalizedUsername.length < 3) {
        throw new BadRequestException('Kullanıcı adı en az 3 karakter olmalıdır');
      }
      const existing = await this.prisma.user.findFirst({
        where: {
          username: normalizedUsername,
          id: { not: userId },
        },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException('Bu kullanıcı adı zaten kullanımda');
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(normalizedUsername ? { username: normalizedUsername } : {}),
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio.trim() } : {}),
        ...(dto.avatarEmoji !== undefined ? { avatarEmoji: dto.avatarEmoji } : {}),
        ...(dto.avatarBg !== undefined ? { avatarBg: dto.avatarBg } : {}),
        ...(dto.profileBgPattern !== undefined
          ? { profileBgPattern: dto.profileBgPattern }
          : {}),
        ...(dto.profileBgThemeId !== undefined
          ? { profileBgThemeId: dto.profileBgThemeId }
          : {}),
        ...(dto.notificationsEnabled !== undefined
          ? { notificationsEnabled: dto.notificationsEnabled }
          : {}),
      },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        bio: true,
        avatarEmoji: true,
        avatarBg: true,
        profileBgPattern: true,
        profileBgThemeId: true,
        role: true,
        adminPermissions: true,
        notificationsEnabled: true,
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

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const matches = await bcrypt.compare(dto.oldPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestException('Mevcut şifreniz hatalı');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return { message: 'Şifreniz başarıyla güncellendi' };
  }

  async getUploadedMemes(userId: string) {
    const memes = await this.prisma.meme.findMany({
      where: {
        uploaderId: userId,
        status: { not: MemeStatus.DELETED }, // Show ACTIVE and PENDING_DELETE
      },
      orderBy: { createdAt: 'desc' },
      include: {
        tags: { include: { tag: true } },
        uploader: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarEmoji: true,
            avatarBg: true,
          },
        },
        savedBy: { where: { userId } },
        ratings: { where: { userId } },
      },
    });

    return memes.map((m) => {
      const formatted = this.memesService.formatMeme(m, userId);
      return {
        ...formatted,
        isPendingDelete: m.status === MemeStatus.PENDING_DELETE,
      };
    });
  }

  async getStarredMemes(userId: string) {
    const ratings = await this.prisma.rating.findMany({
      where: {
        userId,
        isActive: true,
        meme: { status: MemeStatus.ACTIVE },
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        meme: {
          include: {
            tags: { include: { tag: true } },
            uploader: {
              select: {
                id: true,
                username: true,
                fullName: true,
                avatarEmoji: true,
                avatarBg: true,
              },
            },
            savedBy: { where: { userId } },
            ratings: { where: { userId } },
          },
        },
      },
    });

    return ratings.map((r) => {
      const formatted = this.memesService.formatMeme(r.meme, userId);
      return {
        ...formatted,
        userScore: r.score, // specific star score given by the user
      };
    });
  }

  async getSavedMemes(userId: string) {
    const saved = await this.prisma.savedMeme.findMany({
      where: {
        userId,
        meme: { status: MemeStatus.ACTIVE },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        meme: {
          include: {
            tags: { include: { tag: true } },
            uploader: {
              select: {
                id: true,
                username: true,
                fullName: true,
                avatarEmoji: true,
                avatarBg: true,
              },
            },
            savedBy: { where: { userId } },
            ratings: { where: { userId } },
          },
        },
      },
    });

    return saved.map((s) => {
      const formatted = this.memesService.formatMeme(s.meme, userId);
      return {
        ...formatted,
        savedAt: s.createdAt,
      };
    });
  }

  async getPublicProfile(username: string) {
    const cleanUsername = username.replace(/^@+/, '').trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        username: cleanUsername,
        isActive: true,
        deletedAt: null,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        bio: true,
        avatarEmoji: true,
        avatarBg: true,
        profileBgPattern: true,
        profileBgThemeId: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            memes: { where: { status: MemeStatus.ACTIVE } },
            ratings: { where: { isActive: true, meme: { status: MemeStatus.ACTIVE } } },
            savedMemes: { where: { meme: { status: MemeStatus.ACTIVE } } },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const memeInclude = {
      tags: { include: { tag: true } },
      uploader: {
        select: {
          id: true,
          username: true,
          fullName: true,
          avatarEmoji: true,
          avatarBg: true,
        },
      },
    };

    const [uploadedMemes, starredRatings, savedEntries] = await Promise.all([
      this.prisma.meme.findMany({
        where: {
          uploaderId: user.id,
          status: MemeStatus.ACTIVE,
        },
        orderBy: { createdAt: 'desc' },
        take: 60,
        include: memeInclude,
      }),
      this.prisma.rating.findMany({
        where: {
          userId: user.id,
          isActive: true,
          meme: { status: MemeStatus.ACTIVE },
        },
        orderBy: { updatedAt: 'desc' },
        take: 60,
        include: {
          meme: { include: memeInclude },
        },
      }),
      this.prisma.savedMeme.findMany({
        where: {
          userId: user.id,
          meme: { status: MemeStatus.ACTIVE },
        },
        orderBy: { createdAt: 'desc' },
        take: 60,
        include: {
          meme: { include: memeInclude },
        },
      }),
    ]);

    const starredMemes = starredRatings.map((r) => ({
      ...this.memesService.formatMeme(r.meme),
      userScore: r.score,
    }));

    const savedMemes = savedEntries.map((s) => ({
      ...this.memesService.formatMeme(s.meme),
      savedAt: s.createdAt,
    }));

    const badges = await this.getUserBadges(user.id);

    return {
      ...user,
      stats: {
        uploadedCount: user._count.memes,
        starredCount: user._count.ratings,
        savedCount: user._count.savedMemes,
      },
      badges,
      memes: uploadedMemes.map((m) => this.memesService.formatMeme(m)),
      starredMemes,
      savedMemes,
    };
  }

  async deleteAccount(userId: string, dto: DeleteAccountDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.isActive) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    if (user.role === Role.ADMIN || user.role === Role.CEO) {
      throw new ForbiddenException('Yönetici hesapları silinemez');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatch) {
      throw new BadRequestException('Mevcut şifre hatalı');
    }

    await this.prisma.$transaction(async (tx) => {
      const suffix = `${Date.now()}_${user.id.slice(0, 8)}`;

      // 1. Kullanıcıyı pasife al, oturum tokenını sil ve email/username'i serbest bırak
      await tx.user.update({
        where: { id: userId },
        data: {
          isActive: false,
          deletedAt: new Date(),
          refreshTokenHash: null,
          email: `deleted_${suffix}@deleted.local`,
          username: `deleted_${suffix}`,
        },
      });

      // 2. Kullanıcının yüklediği tüm gönderileri (Meme) pasife al
      await tx.meme.updateMany({
        where: { uploaderId: userId, status: { not: MemeStatus.DELETED } },
        data: { status: MemeStatus.DELETED },
      });

      // 3. Kullanıcının verdiği tüm yıldızları pasife al ve etkilenen memelerin puanını güncelle
      const affectedRatings = await tx.rating.findMany({
        where: { userId, isActive: true },
        select: { memeId: true },
      });

      if (affectedRatings.length > 0) {
        await tx.rating.updateMany({
          where: { userId, isActive: true },
          data: { isActive: false },
        });

        const uniqueMemeIds = Array.from(new Set(affectedRatings.map((r) => r.memeId)));
        for (const memeId of uniqueMemeIds) {
          const aggregation = await tx.rating.aggregate({
            where: { memeId, isActive: true },
            _avg: { score: true },
            _count: { score: true },
          });

          const avgScore = aggregation._avg.score
            ? parseFloat(aggregation._avg.score.toFixed(1))
            : 0;
          const count = aggregation._count.score || 0;

          await tx.meme.update({
            where: { id: memeId },
            data: {
              rating: avgScore,
              ratingCount: count,
            },
          });
        }
      }

      // 4. Bekleyen diğer tüm aktiviteleri (şikayet, silme talebi, etiket önerisi) geçersiz kıl
      await tx.report.updateMany({
        where: { reporterId: userId, status: ReportStatus.PENDING },
        data: { status: ReportStatus.DISMISSED },
      });

      await tx.memeDeleteRequest.updateMany({
        where: { userId, status: RequestStatus.PENDING },
        data: { status: RequestStatus.REJECTED },
      });

      await tx.suggestedTag.updateMany({
        where: { userId, status: RequestStatus.PENDING },
        data: { status: RequestStatus.REJECTED },
      });
    });

    return {
      message: 'Hesabınız pasife alındı ve tüm aktiviteleriniz geçersiz kılındı.',
    };
  }

  private formatRelativeTimeTr(date: Date): string {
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

  async getNotifications(userId: string) {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      targetType: n.targetType ?? undefined,
      targetId: n.targetId ?? undefined,
      time: this.formatRelativeTimeTr(n.createdAt),
      isRead: n.isRead,
    }));
  }

  async setNotificationRead(userId: string, id: string, isRead: boolean) {
    await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead },
    });
    return { id, isRead };
  }

  async markAllNotificationsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { success: true };
  }

  async deleteNotification(userId: string, id: string) {
    await this.prisma.notification.deleteMany({
      where: { id, userId },
    });
    return { id };
  }

  async clearNotifications(userId: string) {
    await this.prisma.notification.deleteMany({
      where: { userId },
    });
    return { success: true };
  }

  async getBlockedUsers(userId: string) {
    const rows = await this.prisma.userBlock.findMany({
      where: { blockerId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        blocked: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarEmoji: true,
            avatarBg: true,
          },
        },
      },
    });

    return rows.map((row) => ({
      id: row.blocked.id,
      username: row.blocked.username,
      fullName: row.blocked.fullName,
      avatarEmoji: row.blocked.avatarEmoji,
      avatarBg: row.blocked.avatarBg,
      blockedAt: row.createdAt,
    }));
  }

  async blockUser(userId: string, targetUsername: string) {
    const cleanUsername = targetUsername.replace(/^@+/, '').trim().toLowerCase();
    if (!cleanUsername) {
      throw new BadRequestException('Geçerli bir kullanıcı adı belirtilmelidir');
    }

    const target = await this.prisma.user.findFirst({
      where: { username: { equals: cleanUsername, mode: 'insensitive' } },
      select: { id: true, username: true },
    });

    if (!target) {
      throw new NotFoundException('Engellenecek kullanıcı bulunamadı');
    }

    if (target.id === userId) {
      throw new BadRequestException('Kendinizi engelleyemezsiniz');
    }

    await this.prisma.userBlock.upsert({
      where: {
        blockerId_blockedId: {
          blockerId: userId,
          blockedId: target.id,
        },
      },
      create: {
        blockerId: userId,
        blockedId: target.id,
      },
      update: {},
    });

    return { blocked: true, username: target.username };
  }

  async unblockUser(userId: string, targetUsername: string) {
    const cleanUsername = targetUsername.replace(/^@+/, '').trim().toLowerCase();
    if (!cleanUsername) {
      return { blocked: false, username: cleanUsername };
    }

    const target = await this.prisma.user.findFirst({
      where: { username: { equals: cleanUsername, mode: 'insensitive' } },
      select: { id: true, username: true },
    });

    if (target) {
      await this.prisma.userBlock.deleteMany({
        where: {
          blockerId: userId,
          blockedId: target.id,
        },
      });
    }

    return { blocked: false, username: target?.username || cleanUsername };
  }
}
