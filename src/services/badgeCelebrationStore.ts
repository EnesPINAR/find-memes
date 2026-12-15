import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { UserBadgeProgress, usersApi } from './api';

export interface BadgeLevelUpEvent {
  id: string;
  badgeKey: UserBadgeProgress['key'];
  categoryTitle: string;
  previousTier: number; // 0 = locked/first unlock, 1..3 = previous tier
  previousTitle: string | null;
  previousTierName: string | null;
  newTier: number; // 1..4
  newTitle: string;
  newTierName: string;
  target: number;
  isPreview?: boolean;
}

const TIER_KEY_PREFIX = 'neydio_badge_tiers_v1_';
const AUDACIOUS_DEMO_KEY = 'neydio_badge_audacious_demo_v1';

let celebrationQueue: BadgeLevelUpEvent[] = [];
const listeners = new Set<() => void>();
let lastCheckTimestamp = 0;
let checkInFlight = false;

function sanitizeKeyPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function readStorageValue(key: string): Promise<string | null> {
  const safeKey = sanitizeKeyPart(key);
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(safeKey);
    }
    return await SecureStore.getItemAsync(safeKey);
  } catch {
    return null;
  }
}

async function writeStorageValue(key: string, value: string): Promise<void> {
  const safeKey = sanitizeKeyPart(key);
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(safeKey, value);
      return;
    }
    await SecureStore.setItemAsync(safeKey, value);
  } catch {
    // ignore storage write failures
  }
}

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore subscriber errors
    }
  });
}

export function getBadgeCelebrationQueue(): BadgeLevelUpEvent[] {
  return celebrationQueue;
}

export function subscribeBadgeCelebrations(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissCurrentBadgeCelebration(): void {
  if (celebrationQueue.length === 0) return;
  celebrationQueue = celebrationQueue.slice(1);
  notifyListeners();
}

export function clearBadgeCelebrations(): void {
  if (celebrationQueue.length === 0) return;
  celebrationQueue = [];
  notifyListeners();
}

function enqueueEvents(events: BadgeLevelUpEvent[]): void {
  if (events.length === 0) return;
  const existingKeys = new Set(
    celebrationQueue.map((item) => `${item.badgeKey}:${item.newTier}`)
  );
  const next = [...celebrationQueue];
  let added = false;
  for (const ev of events) {
    const dedupeKey = `${ev.badgeKey}:${ev.newTier}`;
    if (!existingKeys.has(dedupeKey)) {
      existingKeys.add(dedupeKey);
      next.push(ev);
      added = true;
    }
  }
  if (added) {
    celebrationQueue = next;
    notifyListeners();
  }
}

export async function syncUserBadgesAndDetectUpgrades(
  userId: string,
  username: string | undefined,
  badges: UserBadgeProgress[] | undefined
): Promise<void> {
  if (!userId || !Array.isArray(badges) || badges.length === 0) return;

  const storageKey = `${TIER_KEY_PREFIX}${sanitizeKeyPart(userId)}`;
  const rawStored = await readStorageValue(storageKey);

  let storedMap: Record<string, number> | null = null;
  if (rawStored) {
    try {
      const parsed = JSON.parse(rawStored);
      if (parsed && typeof parsed === 'object') {
        storedMap = parsed;
      }
    } catch {
      storedMap = null;
    }
  }

  const currentMap: Record<string, number> = {};
  for (const badge of badges) {
    currentMap[badge.key] = badge.unlockedTier || 0;
  }

  const detectedEvents: BadgeLevelUpEvent[] = [];

  for (const badge of badges) {
    const prevStored = storedMap ? Number(storedMap[badge.key] ?? 0) : 0;
    const currTier = Number(badge.unlockedTier ?? 0);
    if (currTier > prevStored) {
      const displayPrevTier =
        !storedMap && currTier >= 2 ? currTier - 1 : prevStored;
      const prevTierObj =
        displayPrevTier > 0
          ? badge.tiers.find((t) => t.tier === displayPrevTier)
          : null;
      const newTierObj =
        badge.tiers.find((t) => t.tier === currTier) ||
        badge.tiers[badge.tiers.length - 1];

      detectedEvents.push({
        id: `${badge.key}-${currTier}-${Date.now()}`,
        badgeKey: badge.key,
        categoryTitle: badge.categoryTitle,
        previousTier: displayPrevTier,
        previousTitle: prevTierObj?.title || null,
        previousTierName: prevTierObj?.tierName || null,
        newTier: currTier,
        newTitle: newTierObj?.title || badge.currentTitle,
        newTierName: newTierObj?.tierName || badge.currentTierName || 'Bronz',
        target: newTierObj?.target || badge.currentCount,
      });
    }
  }

  const mergedMap: Record<string, number> = {};
  for (const key of Object.keys(currentMap)) {
    mergedMap[key] = Math.max(Number(storedMap?.[key] ?? 0), currentMap[key]);
  }
  await writeStorageValue(storageKey, JSON.stringify(mergedMap));

  // Tek seferlik @audacious önizleme bildirimi
  const cleanUsername = (username || '').replace(/^@+/, '').trim().toLowerCase();
  if (cleanUsername === 'audacious') {
    const demoShown = await readStorageValue(AUDACIOUS_DEMO_KEY);
    if (demoShown !== '1') {
      await writeStorageValue(AUDACIOUS_DEMO_KEY, '1');
      if (detectedEvents.length === 0) {
        const upgradedBadge = badges.find((b) => (b.unlockedTier || 0) >= 2);
        if (upgradedBadge) {
          const currTier = upgradedBadge.unlockedTier;
          const prevTier = currTier - 1;
          const prevTierObj = upgradedBadge.tiers.find((t) => t.tier === prevTier);
          const newTierObj = upgradedBadge.tiers.find((t) => t.tier === currTier);
          detectedEvents.push({
            id: `audacious-demo-${upgradedBadge.key}-${currTier}`,
            badgeKey: upgradedBadge.key,
            categoryTitle: upgradedBadge.categoryTitle,
            previousTier: prevTier,
            previousTitle: prevTierObj?.title || 'Çırak',
            previousTierName: prevTierObj?.tierName || 'Bronz',
            newTier: currTier,
            newTitle: newTierObj?.title || upgradedBadge.currentTitle,
            newTierName: newTierObj?.tierName || upgradedBadge.currentTierName || 'Gümüş',
            target: newTierObj?.target || upgradedBadge.currentCount,
            isPreview: true,
          });
        } else {
          detectedEvents.push({
            id: 'audacious-demo-uploads-2',
            badgeKey: 'uploads',
            categoryTitle: 'Meme Ustası',
            previousTier: 1,
            previousTitle: 'Çırak Mizahçı',
            previousTierName: 'Bronz',
            newTier: 2,
            newTitle: 'Meme Üreticisi',
            newTierName: 'Gümüş',
            target: 10,
            isPreview: true,
          });
        }
      }
    }
  }

  if (detectedEvents.length > 0) {
    enqueueEvents(detectedEvents);
  }
}

export async function checkAndSyncUserBadges(
  userId: string,
  username?: string,
  force = false
): Promise<void> {
  if (!userId || checkInFlight) return;
  const now = Date.now();
  if (!force && now - lastCheckTimestamp < 3000) return;

  checkInFlight = true;
  lastCheckTimestamp = now;
  try {
    const profile = await usersApi.getProfile();
    if (profile?.badges) {
      await syncUserBadgesAndDetectUpgrades(
        userId,
        username || profile.username,
        profile.badges
      );
    }
  } catch {
    // ignore background profile sync errors
  } finally {
    checkInFlight = false;
  }
}

export function triggerBadgeCelebrationPreview(
  badges: UserBadgeProgress[] = []
): void {
  const upgraded = badges.find((b) => (b.unlockedTier || 0) >= 2);
  let event: BadgeLevelUpEvent;

  if (upgraded) {
    const currTier = upgraded.unlockedTier;
    const prevTier = currTier - 1;
    const prevTierObj = upgraded.tiers.find((t) => t.tier === prevTier);
    const newTierObj = upgraded.tiers.find((t) => t.tier === currTier);
    event = {
      id: `preview-${upgraded.key}-${currTier}-${Date.now()}`,
      badgeKey: upgraded.key,
      categoryTitle: upgraded.categoryTitle,
      previousTier: prevTier,
      previousTitle: prevTierObj?.title || 'Çırak',
      previousTierName: prevTierObj?.tierName || 'Bronz',
      newTier: currTier,
      newTitle: newTierObj?.title || upgraded.currentTitle,
      newTierName: newTierObj?.tierName || upgraded.currentTierName || 'Gümüş',
      target: newTierObj?.target || upgraded.currentCount,
      isPreview: true,
    };
  } else {
    event = {
      id: `preview-uploads-2-${Date.now()}`,
      badgeKey: 'uploads',
      categoryTitle: 'Meme Ustası',
      previousTier: 1,
      previousTitle: 'Çırak Mizahçı',
      previousTierName: 'Bronz',
      newTier: 2,
      newTitle: 'Meme Üreticisi',
      newTierName: 'Gümüş',
      target: 10,
      isPreview: true,
    };
  }

  celebrationQueue = [...celebrationQueue, event];
  notifyListeners();
}
