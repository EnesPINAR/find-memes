import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PushNotificationsService } from '../../common/notifications/push-notifications.service';
import { StorageService } from '../storage/storage.service';
import { CreateMemeDto } from './dto/create-meme.dto';
import { ExploreQueryDto } from './dto/explore-query.dto';
import { SuggestTagDto } from './dto/suggest-tag.dto';
import { MemeDeleteRequestDto } from './dto/delete-request.dto';
import { MemeStatus, RequestStatus, Role, Prisma } from '@prisma/client';
import { assertCleanContent } from '../../common/utils/content-filter';

function fnv1aHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createSeededRng(seedStr: string): () => number {
  let a = fnv1aHash(seedStr) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

@Injectable()
export class MemesService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
    private pushNotifications: PushNotificationsService,
  ) {}

  async create(
    fileOrFiles: Express.Multer.File | Express.Multer.File[] | undefined,
    dto: CreateMemeDto,
    userId: string,
  ) {
    assertCleanContent([dto.title, ...(Array.isArray(dto.tags) ? dto.tags : [])]);

    const files = Array.isArray(fileOrFiles)
      ? fileOrFiles.filter(Boolean)
      : fileOrFiles
      ? [fileOrFiles]
      : [];

    const slides: {
      url: string;
      thumbnailUrl?: string | null;
      mediaType: 'image' | 'video';
    }[] = [];

    let finalAspectRatio = dto.aspectRatio ? Number(dto.aspectRatio) : 1.0;

    if (files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const uploadResult = await this.storageService.uploadFile(files[i]);
        slides.push({
          url: uploadResult.url,
          thumbnailUrl: uploadResult.thumbnailUrl || null,
          mediaType: uploadResult.mediaType === 'VIDEO' ? 'video' : 'image',
        });
        if (i === 0 && !dto.aspectRatio) {
          finalAspectRatio = uploadResult.aspectRatio;
        }
      }
    } else if (dto.mediaItems && dto.mediaItems.trim().length > 0) {
      let parsed: any[] = [];
      try {
        parsed = JSON.parse(dto.mediaItems);
      } catch {
        throw new BadRequestException('Geçersiz mediaItems formatı');
      }
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new BadRequestException('En az bir medya öğesi gereklidir');
      }
      for (const item of parsed.slice(0, 10)) {
        const rawUrl = typeof item?.url === 'string' ? item.url.trim() : '';
        if (!rawUrl) continue;
        const ytMatch = rawUrl.match(
          /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i,
        );
        if (ytMatch) {
          slides.push({
            url: rawUrl,
            thumbnailUrl: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`,
            mediaType: 'video',
          });
        } else {
          const isVid =
            String(item?.mediaType || '').toLowerCase() === 'video' ||
            /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(rawUrl);
          slides.push({
            url: rawUrl,
            thumbnailUrl: item?.thumbnailUrl || null,
            mediaType: isVid ? 'video' : 'image',
          });
        }
      }
    } else if (dto.mediaUrl && dto.mediaUrl.trim().length > 0) {
      const url = dto.mediaUrl.trim();
      const ytMatch = url.match(
        /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i,
      );
      if (ytMatch) {
        slides.push({
          url,
          thumbnailUrl: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`,
          mediaType: 'video',
        });
      } else {
        slides.push({
          url,
          thumbnailUrl: null,
          mediaType: dto.mediaType === 'VIDEO' ? 'video' : 'image',
        });
      }
    }

    if (slides.length === 0) {
      throw new BadRequestException(
        'Lütfen bir görsel veya video dosyası yükleyin ya da geçerli bir medya URL’si girin',
      );
    }

    const firstSlide = slides[0];
    const finalMediaUrl = firstSlide.url;
    const finalThumbnailUrl = firstSlide.thumbnailUrl || undefined;
    const finalMediaType: any = firstSlide.mediaType === 'video' ? 'VIDEO' : 'IMAGE';

    // Parse and sanitize tags
    const tagNames = (Array.isArray(dto.tags) ? dto.tags.join(',') : dto.tags)
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    if (tagNames.length === 0) {
      throw new BadRequestException('En az bir geçerli etiket girmelisiniz');
    }

    // Unique tags
    const uniqueTags = Array.from(new Set(tagNames));

    const aspectRatio = finalAspectRatio;
    const suggestionId = dto.detectiveSuggestionId?.trim() || undefined;

    // Use Prisma transaction to create meme and ensure tags exist
    try {
      const meme = await this.prisma.$transaction(async (tx) => {
        let suggestion: { id: string; requestId: string } | null = null;
        if (suggestionId) {
          suggestion = await tx.detectiveSuggestion.findUnique({
            where: { id: suggestionId },
            select: { id: true, requestId: true },
          });
          if (!suggestion) {
            throw new NotFoundException('Dedektif önerisi bulunamadı');
          }
          const existingMeme = await tx.meme.findUnique({
            where: { detectiveSuggestionId: suggestionId },
            select: { id: true, status: true },
          });
          if (existingMeme?.status === MemeStatus.PENDING) {
            throw new ConflictException('Bu dedektif önerisi zaten admin onayında bekliyor.');
          }
          if (existingMeme?.status === MemeStatus.ACTIVE) {
            throw new ConflictException('Bu dedektif önerisi daha önce sisteme eklenmiş.');
          }

          const uploadsMatch = finalMediaUrl.match(/(\/uploads\/.+)$/i);
          const normalizedPath = uploadsMatch ? uploadsMatch[1] : null;
          const existingByUrl = await tx.meme.findFirst({
            where: {
              status: { in: [MemeStatus.ACTIVE, MemeStatus.PENDING] },
              OR: [
                { mediaUrl: finalMediaUrl },
                ...(normalizedPath ? [{ mediaUrl: { endsWith: normalizedPath } }] : []),
              ],
            },
            select: { id: true, status: true },
          });
          if (existingByUrl?.status === MemeStatus.PENDING) {
            throw new ConflictException('Bu meme zaten admin onayında bekliyor.');
          }
          if (existingByUrl?.status === MemeStatus.ACTIVE) {
            throw new ConflictException('Bu meme zaten sistemde mevcut.');
          }
        }

        // Find or create tags
        const tagRecords = await Promise.all(
          uniqueTags.map(async (name) => {
            return tx.tag.upsert({
              where: { name },
              update: {},
              create: { name },
            });
          }),
        );

        // Create Meme with status PENDING for admin moderation
        const newMeme = await tx.meme.create({
          data: {
            title: dto.title.trim(),
            mediaUrl: finalMediaUrl,
            thumbnailUrl: finalThumbnailUrl,
            mediaType: finalMediaType,
            ...(slides.length > 1
              ? { mediaItems: slides as unknown as Prisma.InputJsonValue }
              : {}),
            aspectRatio,
            uploaderId: userId,
            status: MemeStatus.PENDING,
            ...(suggestionId ? { detectiveSuggestionId: suggestionId } : {}),
            tags: {
              create: tagRecords.map((t) => ({
                tagId: t.id,
              })),
            },
          },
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
          },
        });

        return newMeme;
      });

      if (meme.status === MemeStatus.PENDING) {
        const uploaderLabel = meme.uploader?.username
          ? `@${meme.uploader.username}`
          : 'Bir kullanıcı';
        void this.pushNotifications.notifyAdminsByPermission('manageUploads', {
          type: 'system',
          title: 'Yeni Meme Onay Bekliyor 🛡️',
          message: `${uploaderLabel}, "${meme.title}" başlıklı yeni bir meme yükledi.`,
          targetType: 'admin_queue',
          targetId: meme.id,
          excludeUserId: userId,
        });
      }

      return this.formatMeme(meme);
    } catch (err: any) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Bu dedektif önerisi daha önce sisteme eklenmiş.');
      }
      throw err;
    }
  }

  async getExplore(query: ExploreQueryDto, currentUserId?: string) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.MemeWhereInput = {
      status: MemeStatus.ACTIVE,
    };

    // Filter by tags
    if (query.tags) {
      const filterTags = query.tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0);

      if (filterTags.length > 0) {
        where.tags = {
          some: {
            tag: {
              name: { in: filterTags },
            },
          },
        };
      }
    }

    // Filter by uploader
    if (query.uploader) {
      where.uploader = {
        username: query.uploader.trim().toLowerCase(),
      };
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
      ...(currentUserId
        ? {
            savedBy: { where: { userId: currentUserId } },
            ratings: { where: { userId: currentUserId } },
          }
        : {}),
    };

    if (query.sort === 'latest' || query.sort === 'top') {
      const orderBy: Prisma.MemeOrderByWithRelationInput[] =
        query.sort === 'latest'
          ? [{ createdAt: 'desc' }]
          : [{ rating: 'desc' }, { ratingCount: 'desc' }];

      const [memes, total] = await Promise.all([
        this.prisma.meme.findMany({
          where,
          orderBy,
          skip,
          take: limit,
          include: memeInclude,
        }),
        this.prisma.meme.count({ where }),
      ]);

      return {
        data: memes.map((m) => this.formatMeme(m, currentUserId)),
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page * limit < total,
        },
      };
    }

    // Trending / Popularity + Discovery (3:1 interleave) algorithm
    const candidates = await this.prisma.meme.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 2500,
      select: {
        id: true,
        rating: true,
        ratingCount: true,
        createdAt: true,
        _count: { select: { savedBy: true } },
      },
    });

    const total = candidates.length;
    if (total === 0) {
      return {
        data: [],
        meta: {
          total: 0,
          page,
          limit,
          totalPages: 0,
          hasNextPage: false,
        },
      };
    }

    const nowMs = Date.now();
    const scored = candidates
      .map((m) => {
        const ageDays = Math.max(
          0,
          (nowMs - m.createdAt.getTime()) / (1000 * 60 * 60 * 24),
        );
        const freshnessBoost = Math.max(0, 3.0 * Math.exp(-ageDays / 10));
        const popularityScore =
          m.rating * Math.log2(m.ratingCount + 1) * 3.0 +
          m._count.savedBy * 1.8 +
          freshnessBoost;
        return {
          id: m.id,
          popularityScore,
          createdAtMs: m.createdAt.getTime(),
        };
      })
      .sort(
        (a, b) =>
          b.popularityScore - a.popularityScore || b.createdAtMs - a.createdAtMs,
      );

    const popularSplit = Math.ceil(scored.length * 0.65);
    const popularPool = scored.slice(0, popularSplit).map((x) => x.id);
    const discoveryPool = scored.slice(popularSplit).map((x) => x.id);

    const hourlyKey = new Date().toISOString().slice(0, 13);
    const rng = createSeededRng(`${query.seed?.trim() || hourlyKey}:${query.tags || ''}`);

    // Shuffle popular pool gently within bands of 8 so it feels organic rather than a rigid leaderboard
    const bandSize = 8;
    const organicPopular: string[] = [];
    for (let i = 0; i < popularPool.length; i += bandSize) {
      const band = popularPool.slice(i, i + bandSize);
      organicPopular.push(...shuffleInPlace(band, rng));
    }

    // Fully shuffle discovery pool so every less-popular post gets a fair chance
    shuffleInPlace(discoveryPool, rng);

    // Interleave strictly 3 Popular : 1 Discovery (every 4th post is a discovery post)
    const interleavedIds: string[] = [];
    let pIdx = 0;
    let dIdx = 0;
    while (pIdx < organicPopular.length || dIdx < discoveryPool.length) {
      for (let k = 0; k < 3 && pIdx < organicPopular.length; k++) {
        interleavedIds.push(organicPopular[pIdx++]);
      }
      if (dIdx < discoveryPool.length) {
        interleavedIds.push(discoveryPool[dIdx++]);
      }
      if (pIdx >= organicPopular.length && dIdx < discoveryPool.length) {
        while (dIdx < discoveryPool.length) {
          interleavedIds.push(discoveryPool[dIdx++]);
        }
      }
    }

    const pageIds = interleavedIds.slice(skip, skip + limit);
    if (pageIds.length === 0) {
      return {
        data: [],
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          hasNextPage: false,
        },
      };
    }

    const memes = await this.prisma.meme.findMany({
      where: { id: { in: pageIds } },
      include: memeInclude,
    });
    const memeById = new Map(memes.map((m) => [m.id, m]));
    const orderedMemes = pageIds
      .map((id) => memeById.get(id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));

    return {
      data: orderedMemes.map((m) => this.formatMeme(m, currentUserId)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
      },
    };
  }

  async getRandom(currentUserId?: string) {
    const activeCount = await this.prisma.meme.count({
      where: { status: MemeStatus.ACTIVE },
    });

    if (activeCount === 0) {
      throw new NotFoundException('Henüz görüntülenebilecek aktif meme bulunmuyor');
    }

    const randomOffset = Math.floor(Math.random() * activeCount);

    const [randomMeme] = await this.prisma.meme.findMany({
      where: { status: MemeStatus.ACTIVE },
      skip: randomOffset,
      take: 1,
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
        ...(currentUserId
          ? {
              savedBy: { where: { userId: currentUserId } },
              ratings: { where: { userId: currentUserId } },
            }
          : {}),
      },
    });

    return this.formatMeme(randomMeme, currentUserId);
  }

  async getPopularTags(limit = 15): Promise<{ name: string; count: number }[]> {
    const safeLimit = Math.max(1, Math.min(30, Number(limit) || 15));

    const grouped = await this.prisma.memeTag.groupBy({
      by: ['tagId'],
      where: {
        meme: { status: MemeStatus.ACTIVE },
      },
      _count: {
        tagId: true,
      },
      orderBy: {
        _count: {
          tagId: 'desc',
        },
      },
      take: safeLimit,
    });

    if (grouped.length === 0) return [];

    const tagIds = grouped.map((g) => g.tagId);
    const tags = await this.prisma.tag.findMany({
      where: { id: { in: tagIds } },
      select: { id: true, name: true },
    });
    const tagMap = new Map(tags.map((t) => [t.id, t.name]));

    return grouped
      .map((g) => ({
        name: tagMap.get(g.tagId) || '',
        count: g._count.tagId,
      }))
      .filter((t) => Boolean(t.name))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'tr'));
  }

  async getById(id: string, currentUserId?: string) {
    const meme = await this.prisma.meme.findUnique({
      where: { id },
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
        ...(currentUserId
          ? {
              savedBy: { where: { userId: currentUserId } },
              ratings: { where: { userId: currentUserId } },
            }
          : {}),
      },
    });

    if (!meme) {
      throw new NotFoundException('Meme bulunamadı');
    }

    // Only allow viewing inactive memes if user is the uploader
    if (meme.status === MemeStatus.DELETED) {
      throw new NotFoundException('Bu meme silinmiştir');
    }

    if (meme.status === MemeStatus.PENDING_DELETE && meme.uploaderId !== currentUserId) {
      // Still allow viewing or inform
    }

    return this.formatMeme(meme, currentUserId);
  }

  async suggestTag(memeId: string, dto: SuggestTagDto, userId: string) {
    const actor = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (actor && (actor.role === Role.ADMIN || actor.role === Role.CEO)) {
      throw new BadRequestException(
        'Yöneticiler etiket önerisi yerine memeyi doğrudan düzenleyebilir',
      );
    }

    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
      include: { tags: { include: { tag: true } } },
    });

    if (meme?.status === MemeStatus.PENDING) {
      throw new BadRequestException(
        'Henüz onaylanmamış bir meme için etiket önerisi gönderilemez',
      );
    }

    if (!meme || meme.status !== MemeStatus.ACTIVE) {
      throw new NotFoundException('Meme bulunamadı veya aktif değil');
    }

    const cleanTagName = dto.tagName.trim().toLowerCase();
    assertCleanContent([cleanTagName]);

    // Check if tag already exists on meme
    const existsOnMeme = meme.tags.some((mt) => mt.tag.name === cleanTagName);
    if (existsOnMeme) {
      throw new ConflictException('Bu etiket zaten bu meme üzerinde bulunuyor');
    }

    // Check if already suggested and pending
    const existingPending = await this.prisma.suggestedTag.findFirst({
      where: {
        memeId,
        tagName: cleanTagName,
        status: RequestStatus.PENDING,
      },
    });

    if (existingPending) {
      throw new ConflictException('Bu etiket zaten onay kuyruğunda bekliyor');
    }

    const suggestion = await this.prisma.suggestedTag.create({
      data: {
        memeId,
        userId,
        tagName: cleanTagName,
        status: RequestStatus.PENDING,
      },
    });

    void this.pushNotifications.notifyAdminsByPermission('manageTags', {
      type: 'system',
      title: 'Yeni Etiket Önerisi 🏷️',
      message: `"${meme.title}" meme'i için "#${cleanTagName}" etiketi önerildi.`,
      targetType: 'admin_queue',
      targetId: suggestion.id,
      excludeUserId: userId,
    });

    return {
      message: 'Etiket öneriniz yönetici onayına gönderildi',
      suggestion,
    };
  }

  async deletePendingMeme(memeId: string, userId: string) {
    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
    });

    if (!meme) {
      throw new NotFoundException('Meme bulunamadı');
    }

    if (meme.uploaderId !== userId) {
      throw new ForbiddenException('Sadece kendi yüklediğiniz memeleri silebilirsiniz');
    }

    if (meme.status !== MemeStatus.PENDING) {
      throw new BadRequestException(
        'Yalnızca onay bekleyen memeler doğrudan silinebilir. Yayındaki memeler için silme talebi oluşturun.',
      );
    }

    await this.prisma.meme.delete({
      where: { id: memeId },
    });

    try {
      if (meme.mediaUrl) {
        await this.storageService.deleteFile(meme.mediaUrl);
      }
      if (meme.thumbnailUrl) {
        await this.storageService.deleteFile(meme.thumbnailUrl);
      }
    } catch {
      // Best-effort storage cleanup
    }

    return {
      message: 'Onay bekleyen meme doğrudan silindi',
      deletedDirectly: true,
    };
  }

  async createDeleteRequest(memeId: string, dto: MemeDeleteRequestDto, userId: string) {
    const meme = await this.prisma.meme.findUnique({
      where: { id: memeId },
    });

    if (!meme) {
      throw new NotFoundException('Meme bulunamadı');
    }

    if (meme.uploaderId !== userId) {
      throw new ForbiddenException('Sadece kendi yüklediğiniz memeler için silme talebi oluşturabilirsiniz');
    }

    if (meme.status === MemeStatus.PENDING) {
      return this.deletePendingMeme(memeId, userId);
    }

    if (meme.status === MemeStatus.PENDING_DELETE) {
      throw new ConflictException('Bu meme için zaten bekleyen bir silme talebi mevcut');
    }

    if (meme.status === MemeStatus.DELETED) {
      throw new BadRequestException('Bu meme zaten silinmiş');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const deleteRequest = await tx.memeDeleteRequest.create({
        data: {
          memeId,
          userId,
          reason: dto.reason.trim(),
          note: dto.note?.trim(),
          status: RequestStatus.PENDING,
        },
      });

      await tx.meme.update({
        where: { id: memeId },
        data: { status: MemeStatus.PENDING_DELETE },
      });

      return deleteRequest;
    });

    void this.pushNotifications.notifyAdminsByPermission('manageDeletes', {
      type: 'delete_request',
      title: 'Yeni Silme Talebi 🗑️',
      message: `"${meme.title}" meme'i için silme talebi oluşturuldu (${dto.reason.trim()}).`,
      targetType: 'admin_queue',
      targetId: result.id,
      excludeUserId: userId,
    });

    return {
      message: 'Silme talebiniz alındı ve meme onay beklemeye alındı',
      deleteRequest: result,
    };
  }

  formatMeme(meme: any, currentUserId?: string) {
    const tags = meme.tags?.map((t: any) => t.tag ? t.tag.name : t.name) || [];
    const isSaved = meme.savedBy ? meme.savedBy.length > 0 : false;
    const userRating = meme.ratings && meme.ratings.length > 0 ? meme.ratings[0].score : null;

    return {
      id: meme.id,
      title: meme.title,
      mediaUrl: meme.mediaUrl,
      thumbnailUrl: meme.thumbnailUrl || null,
      imageUrl: meme.mediaUrl, // Mobile backward compatibility alias
      mediaType: meme.mediaType?.toLowerCase() || 'image',
      ...(Array.isArray(meme.mediaItems) && meme.mediaItems.length > 1
        ? { mediaItems: meme.mediaItems }
        : {}),
      aspectRatio: meme.aspectRatio || 1.0,
      tags,
      uploaderId: meme.uploaderId,
      uploaderNickname: meme.uploader?.username || 'anonim',
      uploaderFullName: meme.uploader?.fullName || 'Anonim',
      uploaderAvatar: meme.uploader?.avatarEmoji || '🐹',
      uploaderBg: meme.uploader?.avatarBg || '#FFE600',
      rating: Number(meme.rating?.toFixed(1) || 0),
      ratingCount: meme.ratingCount || 0,
      status: meme.status,
      createdAt: meme.createdAt,
      isSaved,
      userRating,
    };
  }
}
