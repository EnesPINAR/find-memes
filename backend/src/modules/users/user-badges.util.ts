export interface UserBadgeTier {
  tier: number;
  tierName: 'Bronz' | 'Gümüş' | 'Altın' | 'Elmas';
  target: number;
  title: string;
  color: string;
  unlocked: boolean;
}

export interface UserBadgeProgress {
  key: 'uploads' | 'reports' | 'tags' | 'detective' | 'ratings' | 'saves';
  categoryTitle: string;
  description: string;
  emoji: string;
  currentCount: number;
  unlockedTier: number;
  currentTitle: string;
  currentTierName: string | null;
  badgeColor: string;
  nextTarget: number | null;
  tiers: UserBadgeTier[];
}

export interface UserBadgeCounts {
  activeUploads: number;
  approvedReports: number;
  approvedTags: number;
  solvedDetective: number;
  activeRatings: number;
  savedMemes: number;
}

const TIER_COLORS: Record<number, { name: 'Bronz' | 'Gümüş' | 'Altın' | 'Elmas'; color: string }> = {
  1: { name: 'Bronz', color: '#4ADE80' },
  2: { name: 'Gümüş', color: '#38BDF8' },
  3: { name: 'Altın', color: '#C084FC' },
  4: { name: 'Elmas', color: '#FFE600' },
};

interface BadgeCategoryDef {
  key: UserBadgeProgress['key'];
  categoryTitle: string;
  description: string;
  emoji: string;
  getCount: (c: UserBadgeCounts) => number;
  milestones: { target: number; title: string }[];
}

const BADGE_CATEGORIES: BadgeCategoryDef[] = [
  {
    key: 'uploads',
    categoryTitle: 'Meme Ustası',
    description: 'Onaylanan meme yüklemeleri',
    emoji: '🎨',
    getCount: (c) => c.activeUploads,
    milestones: [
      { target: 5, title: 'Çırak Mizahçı' },
      { target: 10, title: 'Meme Üreticisi' },
      { target: 50, title: 'Mizah Makinesi' },
      { target: 100, title: 'Meme Efsanesi' },
    ],
  },
  {
    key: 'reports',
    categoryTitle: 'Topluluk Muhafızı',
    description: 'Onaylanan (çözüldü) şikayet bildirimleri',
    emoji: '🛡️',
    getCount: (c) => c.approvedReports,
    milestones: [
      { target: 5, title: 'Gözcü' },
      { target: 10, title: 'Nöbetçi' },
      { target: 25, title: 'Topluluk Bekçisi' },
      { target: 50, title: 'Adalet Şövalyesi' },
    ],
  },
  {
    key: 'tags',
    categoryTitle: 'Etiket Gurusu',
    description: 'Onaylanan etiket önerileri',
    emoji: '🏷️',
    getCount: (c) => c.approvedTags,
    milestones: [
      { target: 5, title: 'Etiket Avcısı' },
      { target: 10, title: 'Katalogcu' },
      { target: 50, title: 'Etiket Ustası' },
      { target: 100, title: 'Arşiv Kralı' },
    ],
  },
  {
    key: 'detective',
    categoryTitle: 'Meme Dedektifi',
    description: 'Doğru seçilen dedektif önerileri',
    emoji: '🕵️',
    getCount: (c) => c.solvedDetective,
    milestones: [
      { target: 1, title: 'İlk İz' },
      { target: 5, title: 'Çaylak Dedektif' },
      { target: 15, title: 'Başdedektif' },
      { target: 50, title: 'Sherlock' },
    ],
  },
  {
    key: 'ratings',
    categoryTitle: 'Yıldız Eleştirmen',
    description: 'Memelere verilen yıldız puanları',
    emoji: '⭐',
    getCount: (c) => c.activeRatings,
    milestones: [
      { target: 10, title: 'Seçici' },
      { target: 25, title: 'Gurme' },
      { target: 100, title: 'Baş Eleştirmen' },
      { target: 250, title: 'Jüri Başkanı' },
    ],
  },
  {
    key: 'saves',
    categoryTitle: 'Koleksiyoncu',
    description: 'Kaydedilen favori memeler',
    emoji: '🔖',
    getCount: (c) => c.savedMemes,
    milestones: [
      { target: 10, title: 'Meraklı' },
      { target: 25, title: 'Koleksiyoncu' },
      { target: 100, title: 'Küratör' },
      { target: 250, title: 'Müze Müdürü' },
    ],
  },
];

export function computeUserBadges(counts: UserBadgeCounts): UserBadgeProgress[] {
  return BADGE_CATEGORIES.map((cat) => {
    const currentCount = Math.max(0, cat.getCount(counts));
    const tiers: UserBadgeTier[] = cat.milestones.map((m, idx) => {
      const tierNum = idx + 1;
      const meta = TIER_COLORS[tierNum];
      return {
        tier: tierNum,
        tierName: meta.name,
        target: m.target,
        title: m.title,
        color: meta.color,
        unlocked: currentCount >= m.target,
      };
    });

    const unlockedTiers = tiers.filter((t) => t.unlocked);
    const highest = unlockedTiers[unlockedTiers.length - 1] || null;
    const next = tiers.find((t) => !t.unlocked) || null;

    return {
      key: cat.key,
      categoryTitle: cat.categoryTitle,
      description: cat.description,
      emoji: cat.emoji,
      currentCount,
      unlockedTier: highest ? highest.tier : 0,
      currentTitle: highest ? highest.title : cat.categoryTitle,
      currentTierName: highest ? highest.tierName : null,
      badgeColor: highest ? highest.color : '#F1F5F9',
      nextTarget: next ? next.target : null,
      tiers,
    };
  });
}
