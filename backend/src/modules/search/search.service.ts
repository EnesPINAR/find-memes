import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { MemesService } from '../memes/memes.service';
import { MemeStatus } from '@prisma/client';
import { scoreMemeMatch } from '../../common/utils/fuzzy-search';

export interface SearchResponse {
  query: string;
  bestMatch: any;
  alternatives: any[];
  noExactMatch?: boolean;
}

@Injectable()
export class SearchService {
  constructor(
    private prisma: PrismaService,
    private memesService: MemesService,
  ) {}

  async search(query: string, currentUserId?: string): Promise<SearchResponse> {
    const cleanQuery = (query || '').trim().toLowerCase();

    // If query is empty, return top trending memes
    if (!cleanQuery) {
      const trendingMemes = await this.prisma.meme.findMany({
        where: { status: MemeStatus.ACTIVE },
        orderBy: [{ ratingCount: 'desc' }, { rating: 'desc' }],
        take: 5,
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

      const formatted = trendingMemes.map((m) =>
        this.memesService.formatMeme(m, currentUserId),
      );

      return {
        query: 'Trend Memeler',
        bestMatch: formatted[0] || null,
        alternatives: formatted.slice(1, 5),
      };
    }

    // Fetch active memes and rank them with Turkish-aware fuzzy search
    const activeMemes = await this.prisma.meme.findMany({
      where: { status: MemeStatus.ACTIVE },
      orderBy: [{ ratingCount: 'desc' }, { createdAt: 'desc' }],
      take: 500,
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

    const scored = activeMemes
      .map((meme) => {
        const matchScore = scoreMemeMatch(
          {
            title: meme.title,
            tags: meme.tags.map((t) => t.tag.name),
            uploaderUsername: meme.uploader?.username,
            uploaderFullName: meme.uploader?.fullName,
          },
          cleanQuery,
        );
        if (matchScore <= 0) return null;

        const popularityBonus =
          meme.rating * 3 + Math.min(meme.ratingCount, 30) * 0.5;
        return {
          meme,
          score: matchScore + popularityBonus,
        };
      })
      .filter((entry): entry is { meme: (typeof activeMemes)[number]; score: number } => entry !== null);

    if (scored.length > 0) {
      scored.sort((a, b) => b.score - a.score);

      const bestMatch = this.memesService.formatMeme(scored[0].meme, currentUserId);
      const otherMatches = scored
        .slice(1)
        .map((s) => this.memesService.formatMeme(s.meme, currentUserId));

      let alternatives = [...otherMatches];

      // If we have fewer than 4 alternatives, fill up with top trending memes
      if (alternatives.length < 4) {
        const excludedIds = [bestMatch.id, ...alternatives.map((a) => a.id)];
        const fillers = await this.prisma.meme.findMany({
          where: {
            status: MemeStatus.ACTIVE,
            id: { notIn: excludedIds },
          },
          orderBy: [{ ratingCount: 'desc' }, { rating: 'desc' }],
          take: 4 - alternatives.length,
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

        alternatives = [
          ...alternatives,
          ...fillers.map((f) => this.memesService.formatMeme(f, currentUserId)),
        ];
      }

      return {
        query,
        bestMatch,
        alternatives: alternatives.slice(0, 4),
      };
    }

    // Fallback if no exact match: get top trending memes
    const trending = await this.prisma.meme.findMany({
      where: { status: MemeStatus.ACTIVE },
      orderBy: [{ ratingCount: 'desc' }, { rating: 'desc' }],
      take: 5,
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

    const formattedTrending = trending.map((m) =>
      this.memesService.formatMeme(m, currentUserId),
    );

    return {
      query,
      noExactMatch: true,
      bestMatch: formattedTrending[0] || null,
      alternatives: formattedTrending.slice(1, 5),
    };
  }
}
