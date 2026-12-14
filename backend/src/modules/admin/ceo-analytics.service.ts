import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { MediaType, MemeStatus } from '@prisma/client';

const TR_OFFSET_MS = 3 * 60 * 60 * 1000;

const HOURLY_SLOTS = [
  { label: '00-04', startHour: 0, endHour: 4 },
  { label: '04-08', startHour: 4, endHour: 8 },
  { label: '08-12', startHour: 8, endHour: 12 },
  { label: '12-16', startHour: 12, endHour: 16 },
  { label: '16-20', startHour: 16, endHour: 20 },
  { label: '20-24', startHour: 20, endHour: 24 },
];

// JS getUTCDay(): 0 = Sun, 1 = Mon ... 6 = Sat -> map to Monday-first index
const WEEKDAYS_TR = [
  { short: 'Pzt', full: 'Pazartesi', utcDay: 1 },
  { short: 'Sal', full: 'Salı', utcDay: 2 },
  { short: 'Çar', full: 'Çarşamba', utcDay: 3 },
  { short: 'Per', full: 'Perşembe', utcDay: 4 },
  { short: 'Cum', full: 'Cuma', utcDay: 5 },
  { short: 'Cmt', full: 'Cumartesi', utcDay: 6 },
  { short: 'Paz', full: 'Pazar', utcDay: 0 },
];

function toTurkeyDate(date: Date): Date {
  return new Date(date.getTime() + TR_OFFSET_MS);
}

function toTrDayKey(date: Date): string {
  const tr = toTurkeyDate(date);
  const y = tr.getUTCFullYear();
  const m = String(tr.getUTCMonth() + 1).padStart(2, '0');
  const d = String(tr.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Injectable()
export class CeoAnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAnalytics(rawDays?: number) {
    const days: 7 | 30 | 90 =
      rawDays === 7 ? 7 : rawDays === 90 ? 90 : 30;

    const now = new Date();
    const trNow = toTurkeyDate(now);
    const startOfTodayTr = new Date(
      Date.UTC(trNow.getUTCFullYear(), trNow.getUTCMonth(), trNow.getUTCDate()) -
        TR_OFFSET_MS,
    );
    const since7d = new Date(startOfTodayTr.getTime() - 6 * 24 * 60 * 60 * 1000);
    const sinceRange = new Date(
      startOfTodayTr.getTime() - (days - 1) * 24 * 60 * 60 * 1000,
    );

    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      activeSessionUsers,
      newUsersToday,
      newUsers7d,
      newUsersRange,
      notificationsEnabledCount,
      totalActiveMemes,
      pendingMemes,
      totalRatings,
      totalSaves,
      totalDetectiveRequests,
      totalDetectiveSuggestions,
      totalTagSuggestions,
      totalReports,
      totalBlocks,
      activeMediaRows,
      ratingGroups,
      recentUsers,
      memeDates,
      ratingDates,
      saveDates,
      detectiveReqDates,
      detectiveSugDates,
      tagSugDates,
      topTagsRaw,
      topUsersRaw,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { isActive: true } }),
      this.prisma.user.count({ where: { isActive: false } }),
      this.prisma.user.count({
        where: { isActive: true, activeSessionId: { not: null } },
      }),
      this.prisma.user.count({ where: { createdAt: { gte: startOfTodayTr } } }),
      this.prisma.user.count({ where: { createdAt: { gte: since7d } } }),
      this.prisma.user.count({ where: { createdAt: { gte: sinceRange } } }),
      this.prisma.user.count({
        where: { isActive: true, notificationsEnabled: true },
      }),
      this.prisma.meme.count({ where: { status: MemeStatus.ACTIVE } }),
      this.prisma.meme.count({ where: { status: MemeStatus.PENDING } }),
      this.prisma.rating.count({ where: { isActive: true } }),
      this.prisma.savedMeme.count(),
      this.prisma.detectiveRequest.count(),
      this.prisma.detectiveSuggestion.count(),
      this.prisma.suggestedTag.count(),
      this.prisma.report.count(),
      this.prisma.userBlock.count(),
      this.prisma.meme.findMany({
        where: { status: MemeStatus.ACTIVE },
        select: { mediaType: true, mediaItems: true },
        take: 5000,
      }),
      this.prisma.rating.groupBy({
        by: ['score'],
        where: { isActive: true },
        _count: { _all: true },
      }),
      this.prisma.user.findMany({
        where: { createdAt: { gte: since7d } },
        select: { createdAt: true },
        take: 5000,
      }),
      this.prisma.meme.findMany({
        where: { createdAt: { gte: sinceRange } },
        select: { createdAt: true },
        take: 5000,
      }),
      this.prisma.rating.findMany({
        where: { isActive: true, createdAt: { gte: sinceRange } },
        select: { createdAt: true },
        take: 5000,
      }),
      this.prisma.savedMeme.findMany({
        where: { createdAt: { gte: sinceRange } },
        select: { createdAt: true },
        take: 5000,
      }),
      this.prisma.detectiveRequest.findMany({
        where: { createdAt: { gte: sinceRange } },
        select: { createdAt: true },
        take: 5000,
      }),
      this.prisma.detectiveSuggestion.findMany({
        where: { createdAt: { gte: sinceRange } },
        select: { createdAt: true },
        take: 5000,
      }),
      this.prisma.suggestedTag.findMany({
        where: { createdAt: { gte: sinceRange } },
        select: { createdAt: true },
        take: 5000,
      }),
      this.prisma.tag.findMany({
        select: {
          name: true,
          _count: {
            select: {
              memes: {
                where: { meme: { status: MemeStatus.ACTIVE } },
              },
            },
          },
        },
        orderBy: {
          memes: { _count: 'desc' },
        },
        take: 8,
      }),
      this.prisma.user.findMany({
        where: { isActive: true },
        select: {
          id: true,
          username: true,
          fullName: true,
          avatarEmoji: true,
          avatarBg: true,
          role: true,
          createdAt: true,
          _count: {
            select: {
              memes: true,
              ratings: true,
              savedMemes: true,
              detectiveRequests: true,
              detectiveSuggestions: true,
            },
          },
        },
        take: 200,
      }),
    ]);

    let imageCount = 0;
    let videoCount = 0;
    let carouselCount = 0;
    for (const row of activeMediaRows) {
      if (row.mediaType === MediaType.VIDEO) videoCount += 1;
      else imageCount += 1;

      if (Array.isArray(row.mediaItems) && row.mediaItems.length > 1) {
        carouselCount += 1;
      }
    }

    const scoreMap = new Map<number, number>();
    let ratingScoreSum = 0;
    let ratingTotalCount = 0;
    for (const grp of ratingGroups) {
      const cnt = grp._count._all;
      scoreMap.set(grp.score, cnt);
      ratingScoreSum += grp.score * cnt;
      ratingTotalCount += cnt;
    }
    const avgRatingScore =
      ratingTotalCount > 0
        ? Number((ratingScoreSum / ratingTotalCount).toFixed(1))
        : 0;

    const ratingDistribution = [5, 4, 3, 2, 1].map((score) => ({
      score,
      count: scoreMap.get(score) || 0,
    }));

    const hourlyCounts = HOURLY_SLOTS.map(() => 0);
    const weekdayCounts = WEEKDAYS_TR.map(() => 0);

    const dailyMap = new Map<
      string,
      { date: string; label: string; newUsers: number; actions: number }
    >();
    for (let i = 6; i >= 0; i--) {
      const dayDt = new Date(startOfTodayTr.getTime() - i * 24 * 60 * 60 * 1000);
      const trDay = toTurkeyDate(dayDt);
      const key = toTrDayKey(dayDt);
      const weekdayMeta = WEEKDAYS_TR.find((w) => w.utcDay === trDay.getUTCDay());
      dailyMap.set(key, {
        date: key,
        label: weekdayMeta ? weekdayMeta.short : key.slice(5),
        newUsers: 0,
        actions: 0,
      });
    }

    for (const u of recentUsers) {
      const key = toTrDayKey(u.createdAt);
      const entry = dailyMap.get(key);
      if (entry) entry.newUsers += 1;
    }

    const allActionDates = [
      ...memeDates,
      ...ratingDates,
      ...saveDates,
      ...detectiveReqDates,
      ...detectiveSugDates,
      ...tagSugDates,
    ];

    for (const row of allActionDates) {
      const tr = toTurkeyDate(row.createdAt);
      const hour = tr.getUTCHours();
      const slotIdx = Math.min(5, Math.floor(hour / 4));
      hourlyCounts[slotIdx] += 1;

      const utcDay = tr.getUTCDay();
      const weekdayIdx = WEEKDAYS_TR.findIndex((w) => w.utcDay === utcDay);
      if (weekdayIdx >= 0) {
        weekdayCounts[weekdayIdx] += 1;
      }

      const dayKey = toTrDayKey(row.createdAt);
      const dailyEntry = dailyMap.get(dayKey);
      if (dailyEntry) {
        dailyEntry.actions += 1;
      }
    }

    const hourlyBuckets = HOURLY_SLOTS.map((slot, idx) => ({
      label: slot.label,
      count: hourlyCounts[idx],
    }));

    const weekdayBuckets = WEEKDAYS_TR.map((day, idx) => ({
      label: day.short,
      fullLabel: day.full,
      count: weekdayCounts[idx],
    }));

    const dailyTrend = Array.from(dailyMap.values());

    let peakHourLabel = 'Henüz veri yok';
    let maxHourCount = 0;
    for (const b of hourlyBuckets) {
      if (b.count > maxHourCount) {
        maxHourCount = b.count;
        peakHourLabel = b.label;
      }
    }

    let peakDayLabel = 'Henüz veri yok';
    let maxDayCount = 0;
    for (const d of weekdayBuckets) {
      if (d.count > maxDayCount) {
        maxDayCount = d.count;
        peakDayLabel = d.fullLabel;
      }
    }

    const safeActiveUsers = Math.max(activeUsers, 1);
    const notificationsEnabledPct =
      activeUsers > 0
        ? Math.round((notificationsEnabledCount / activeUsers) * 100)
        : 0;

    const topTags = topTagsRaw
      .map((t) => ({ name: t.name, count: t._count.memes }))
      .filter((t) => t.count > 0);

    const topUsers = topUsersRaw
      .map((u) => {
        const uploaded = u._count.memes;
        const ratings = u._count.ratings;
        const saves = u._count.savedMemes;
        const detective =
          u._count.detectiveRequests + u._count.detectiveSuggestions;
        const activityScore =
          uploaded * 5 + detective * 3 + ratings * 2 + saves;
        return {
          id: u.id,
          username: u.username,
          fullName: u.fullName,
          avatarEmoji: u.avatarEmoji,
          avatarBg: u.avatarBg,
          role: u.role,
          uploaded,
          ratings,
          saves,
          detective,
          activityScore,
        };
      })
      .sort((a, b) => b.activityScore - a.activityScore)
      .slice(0, 10);

    return {
      rangeDays: days,
      generatedAt: now.toISOString(),
      overview: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        activeSessionUsers,
        newUsersToday,
        newUsers7d,
        newUsersRange,
        notificationsEnabledCount,
        notificationsEnabledPct,
        totalActiveMemes,
        pendingMemes,
        totalRatings,
        totalSaves,
        totalInteractions: totalRatings + totalSaves,
        avgRatingScore,
        totalDetectiveRequests,
        totalDetectiveSuggestions,
        totalTagSuggestions,
        totalReports,
        totalBlocks,
      },
      habits: {
        peakHourLabel,
        peakDayLabel,
        hourlyBuckets,
        weekdayBuckets,
        dailyTrend,
        mediaBreakdown: {
          image: imageCount,
          video: videoCount,
          carousel: carouselCount,
        },
        ratingDistribution,
        perUserAverages: {
          uploadsPerUser: Number((totalActiveMemes / safeActiveUsers).toFixed(1)),
          ratingsPerUser: Number((totalRatings / safeActiveUsers).toFixed(1)),
          savesPerUser: Number((totalSaves / safeActiveUsers).toFixed(1)),
        },
      },
      topTags,
      topUsers,
    };
  }
}
