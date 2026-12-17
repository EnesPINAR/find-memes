import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  FlatList,
  Image,
  Platform,
  useWindowDimensions,
  Share,
  Alert,
  RefreshControl,
  Animated,
  Easing,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import * as Sharing from 'expo-sharing';
import * as SecureStore from 'expo-secure-store';
import { ArrowLeft, Search, X, Plus, Shuffle, Clapperboard } from 'lucide-react-native';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import {
  CartoonCard,
  CartoonButton,
  CartoonSearchInput,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import { PopularTagsBar } from '../components/cartoon/PopularTagsBar';
import { MasonrySkeletonGrid, MasonrySkeletonCard } from '../components/cartoon/CartoonSkeleton';
import { ExploreMasonryPin } from '../components/explore/ExploreMasonryPin';
import { ExploreReelsFeed } from '../components/explore/ExploreReelsFeed';
import { ExploreDetailModal } from '../components/explore/ExploreDetailModal';
import { ExploreFullscreenModal } from '../components/explore/ExploreFullscreenModal';
import { ExploreReportModal } from '../components/explore/ExploreReportModal';
import { ExploreTagSuggestModal } from '../components/explore/ExploreTagSuggestModal';
import { AdminQuickModerateModals } from '../components/admin/AdminQuickModerateModals';
import { MemeItem } from '../types/meme';
import { memesApi, reportsApi, resolveMediaUrl } from '../services/api';
import { ExploreFeedAdCard } from '../components/ads/ExploreFeedAdCard';
import { trackMemeDetailOpenAndMaybeShowAd, isAdsAvailable } from '../services/adManager';
import { rankMemesByQuery } from '../utils/fuzzySearch';
import { getModerationState, subscribeModeration, hideMemeId } from '../services/moderationStore';

interface ExploreScreenProps {
  onBackToHome: () => void;
  onSearchTagOrQuery: (query: string) => void;
  onOpenAddMeme: (tag?: string) => void;
  onTabPress: (tab: TabType) => void;
  onOpenMemeDetective?: () => void;
  savedMemeIds?: string[];
  onToggleSaveMeme?: (memeId: string) => void;
  isAdmin?: boolean;
  onOpenUserProfile?: (username: string) => void;
}

// Fallback deterministic varied ratios if an item has no aspectRatio yet
const FALLBACK_RATIOS = [0.68, 1.22, 0.95, 0.64, 0.78, 1.15, 0.66, 1.28];

const EXPLORE_PAGE_SIZE = 24;

// Keep last successfully loaded explore feed in memory so tab switches render instantly
let cachedExploreMemes: MemeItem[] = [];
let cachedExplorePage = 1;
let cachedExploreHasMore = true;
let cachedExploreSeed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const normalizeExploreItems = (rawItems: MemeItem[]): MemeItem[] =>
  rawItems.map((m) => ({
    ...m,
    imageUrl: resolveMediaUrl(m.imageUrl || (m as any).mediaUrl),
    thumbnailUrl: m.thumbnailUrl ? resolveMediaUrl(m.thumbnailUrl) : null,
  }));

const PIN_OVERHEAD = 37; // 6 (footerTop) + 17 (title lineHeight) + 14 (card marginBottom)

function balanceChunkColumns(
  left: { meme: MemeItem; cardHeight: number }[],
  right: { meme: MemeItem; cardHeight: number }[],
  leftTotalHeight: number,
  rightTotalHeight: number,
): { leftTotalHeight: number; rightTotalHeight: number } {
  let lH = leftTotalHeight;
  let rH = rightTotalHeight;
  let diff = Math.abs(lH - rH);
  let safety = 0;

  while (diff > 0 && left.length > 0 && right.length > 0 && safety < 20) {
    safety += 1;
    const shorter = lH < rH ? left : right;
    const taller = lH < rH ? right : left;
    const growCount = Math.min(3, shorter.length);
    const shrinkCount = Math.min(3, taller.length);
    let moved = 0;

    for (let i = 0; i < growCount && diff > 0; i++) {
      const idx = shorter.length - 1 - i;
      const room = 275 - shorter[idx].cardHeight;
      if (room > 0) {
        const delta = Math.min(room, Math.ceil(diff / (growCount - i)));
        shorter[idx].cardHeight += delta;
        if (lH < rH) lH += delta;
        else rH += delta;
        diff = Math.abs(lH - rH);
        moved += delta;
      }
    }

    for (let i = 0; i < shrinkCount && diff > 0; i++) {
      const idx = taller.length - 1 - i;
      const room = taller[idx].cardHeight - 120;
      if (room > 0) {
        const delta = Math.min(room, Math.ceil(diff / (shrinkCount - i)));
        taller[idx].cardHeight -= delta;
        if (lH < rH) rH -= delta;
        else lH -= delta;
        diff = Math.abs(lH - rH);
        moved += delta;
      }
    }

    if (moved === 0) break;
  }

  return { leftTotalHeight: lH, rightTotalHeight: rH };
}

interface MasonryChunk {
  id: string;
  leftColumn: { meme: MemeItem; cardHeight: number }[];
  rightColumn: { meme: MemeItem; cardHeight: number }[];
  leftTotalHeight: number;
  rightTotalHeight: number;
  showAdAfter: boolean;
}

interface PaginationSkeletonItem {
  key: string;
  height: number;
  titleWidth: `${number}%`;
}

interface ExploreMasonryChunkRowProps {
  chunk: MasonryChunk;
  ratingsMap: Record<string, number>;
  onPressMeme: (meme: MemeItem) => void;
  leftSkeletons?: PaginationSkeletonItem[];
  rightSkeletons?: PaginationSkeletonItem[];
}

const ExploreMasonryChunkRowComponent: React.FC<ExploreMasonryChunkRowProps> = ({
  chunk,
  ratingsMap,
  onPressMeme,
  leftSkeletons,
  rightSkeletons,
}) => (
  <View style={styles.chunkRowWrap}>
    <View style={styles.masonryContainer}>
      <View style={styles.masonryColumn}>
        {chunk.leftColumn.map((item) => (
          <ExploreMasonryPin
            key={item.meme.id}
            meme={item.meme}
            cardHeight={item.cardHeight}
            avgRating={ratingsMap[item.meme.id] ?? item.meme.rating ?? 0}
            onPress={onPressMeme}
          />
        ))}
        {leftSkeletons?.map((sk) => (
          <MasonrySkeletonCard
            key={sk.key}
            height={sk.height}
            titleWidth={sk.titleWidth}
            theme="light"
          />
        ))}
      </View>

      <View style={styles.masonryColumn}>
        {chunk.rightColumn.map((item) => (
          <ExploreMasonryPin
            key={item.meme.id}
            meme={item.meme}
            cardHeight={item.cardHeight}
            avgRating={ratingsMap[item.meme.id] ?? item.meme.rating ?? 0}
            onPress={onPressMeme}
          />
        ))}
        {rightSkeletons?.map((sk) => (
          <MasonrySkeletonCard
            key={sk.key}
            height={sk.height}
            titleWidth={sk.titleWidth}
            theme="light"
          />
        ))}
      </View>
    </View>

    {chunk.showAdAfter && <ExploreFeedAdCard />}
  </View>
);

const ExploreMasonryChunkRow = React.memo(ExploreMasonryChunkRowComponent);

const EXPLORE_VIEW_MODE_KEY = 'neydio_explore_view_mode_v1';
let cachedExploreViewMode: 'reels' | 'grid' = 'reels';
let hasLoadedViewModePref = false;
let cachedReelsIndex = 0;

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  onBackToHome,
  onSearchTagOrQuery,
  onOpenAddMeme,
  onTabPress,
  savedMemeIds = [],
  onToggleSaveMeme,
  isAdmin = false,
  onOpenUserProfile,
}) => {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const topInset =
    Platform.OS === 'web' && windowWidth > 500 ? 48 : Math.max(insets.top, 20);

  const [filterQuery, setFilterQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [viewMode, setViewModeState] = useState<'reels' | 'grid'>(cachedExploreViewMode);
  const [reelsIndex, setReelsIndexState] = useState<number>(cachedReelsIndex);
  const hasMountedFilterResetRef = useRef(false);
  const [gridHeaderHeight, setGridHeaderHeight] = useState(108);
  const gridHeaderTranslateY = useRef(new Animated.Value(0)).current;
  const gridHeaderVisibleRef = useRef(true);
  const lastGridScrollYRef = useRef(0);
  const feedTransitionAnim = useRef(new Animated.Value(1)).current;
  const pendingFadeInRef = useRef(false);

  const runTagFilterTransition = useCallback(
    (applyChange: () => void) => {
      feedTransitionAnim.stopAnimation();
      Animated.timing(feedTransitionAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) return;
        pendingFadeInRef.current = true;
        applyChange();
      });
    },
    [feedTransitionAnim]
  );

  const animateGridHeader = useCallback(
    (show: boolean) => {
      if (gridHeaderVisibleRef.current === show) return;
      gridHeaderVisibleRef.current = show;
      Animated.timing(gridHeaderTranslateY, {
        toValue: show ? 0 : -gridHeaderHeight,
        duration: 190,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [gridHeaderHeight, gridHeaderTranslateY]
  );

  useEffect(() => {
    if (viewMode === 'grid') {
      gridHeaderVisibleRef.current = true;
      lastGridScrollYRef.current = 0;
      gridHeaderTranslateY.setValue(0);
    }
  }, [viewMode, gridHeaderTranslateY]);

  const handleGridScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      const layoutH = e.nativeEvent.layoutMeasurement.height;
      const contentH = e.nativeEvent.contentSize.height;
      const dy = y - lastGridScrollYRef.current;
      lastGridScrollYRef.current = y;

      if (y <= 16) {
        animateGridHeader(true);
        return;
      }
      if (contentH > layoutH && y + layoutH >= contentH - 8) {
        return;
      }
      if (dy > 6 && y > gridHeaderHeight * 0.6) {
        animateGridHeader(false);
      } else if (dy < -4) {
        animateGridHeader(true);
      }
    },
    [gridHeaderHeight, animateGridHeader]
  );

  const handleReelsIndexChange = useCallback((idx: number) => {
    cachedReelsIndex = idx;
    setReelsIndexState(idx);
  }, []);

  useEffect(() => {
    if (!hasMountedFilterResetRef.current) {
      hasMountedFilterResetRef.current = true;
      return;
    }
    cachedReelsIndex = 0;
    setReelsIndexState(0);
  }, [filterQuery, selectedTags]);

  useEffect(() => {
    if (hasLoadedViewModePref) return;
    hasLoadedViewModePref = true;
    (async () => {
      try {
        const stored =
          Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage
            ? window.localStorage.getItem(EXPLORE_VIEW_MODE_KEY)
            : await SecureStore.getItemAsync(EXPLORE_VIEW_MODE_KEY);
        if (stored === 'reels' || stored === 'grid') {
          cachedExploreViewMode = stored;
          setViewModeState(stored);
        }
      } catch {
        // ignore storage read errors
      }
    })();
  }, []);

  const setViewMode = useCallback((mode: 'reels' | 'grid') => {
    cachedExploreViewMode = mode;
    setViewModeState(mode);
    (async () => {
      try {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(EXPLORE_VIEW_MODE_KEY, mode);
        } else {
          await SecureStore.setItemAsync(EXPLORE_VIEW_MODE_KEY, mode);
        }
      } catch {
        // ignore storage write errors
      }
    })();
  }, []);

  // Live memes loaded from backend API (Prisma / PostgreSQL)
  const [memes, setMemes] = useState<MemeItem[]>(cachedExploreMemes);
  const [isLoading, setIsLoading] = useState(cachedExploreMemes.length === 0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(cachedExploreHasMore);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const pageRef = useRef<number>(cachedExplorePage);
  const hasMoreRef = useRef<boolean>(cachedExploreHasMore);
  const isLoadingMoreRef = useRef<boolean>(false);
  const isInitialLoadingRef = useRef<boolean>(false);
  const measuringIdsRef = useRef<Set<string>>(new Set());

  const tagsParam = useMemo(
    () => (selectedTags.length > 0 ? selectedTags.join(',') : undefined),
    [selectedTags]
  );
  const activeTagsParamRef = useRef<string | undefined>(tagsParam);
  const fetchSeqRef = useRef<number>(0);
  const hasMountedTagsRef = useRef<boolean>(false);
  const exploreSeedRef = useRef<string>(cachedExploreSeed);

  // Dynamic measured aspect ratios (width / height) for newly uploaded images
  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>(
    {}
  );

  // Local 5-star rating maps (meme average vs. current user's own rating)
  const [ratingsMap, setRatingsMap] = useState<Record<string, number>>({});
  const [userRatingsMap, setUserRatingsMap] = useState<Record<string, number>>({});

  // Active meme for detail popup / fullscreen / report / tag suggest
  const [activeMeme, setActiveMeme] = useState<MemeItem | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const [detailSlideIndex, setDetailSlideIndex] = useState(0);

  // Report Modal State
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [reportDescription, setReportDescription] = useState<string>('');
  const [reportError, setReportError] = useState<string | null>(null);

  // Tag Suggestion Modal State
  const [tagSuggestModalVisible, setTagSuggestModalVisible] = useState(false);
  const [suggestTagInput, setSuggestTagInput] = useState<string>('');
  const [suggestedTagsList, setSuggestedTagsList] = useState<string[]>([]);
  const [suggestTagError, setSuggestTagError] = useState<string | null>(null);

  // Admin Quick Moderate State
  const [adminEditTarget, setAdminEditTarget] = useState<MemeItem | null>(null);
  const [adminDeleteTarget, setAdminDeleteTarget] = useState<MemeItem | null>(null);
  const [moderationState, setModerationState] = useState(getModerationState());

  useEffect(() => {
    setModerationState(getModerationState());
    return subscribeModeration(() => {
      setModerationState(getModerationState());
    });
  }, []);

  // Load live memes from backend database (page 1 refresh or full reset)
  const loadLiveMemes = useCallback(
    async (options?: { reset?: boolean; tags?: string }) => {
      const effectiveTags =
        options && 'tags' in options ? options.tags : activeTagsParamRef.current;
      const seq = ++fetchSeqRef.current;
      isInitialLoadingRef.current = true;

      try {
        let res: any;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            res = await memesApi.getExplore(
              effectiveTags,
              1,
              EXPLORE_PAGE_SIZE,
              'trending',
              exploreSeedRef.current
            );
            break;
          } catch (attemptErr) {
            if (attempt === 0 && cachedExploreMemes.length === 0) {
              await new Promise((resolve) => setTimeout(resolve, 600));
              continue;
            }
            throw attemptErr;
          }
        }

        if (seq !== fetchSeqRef.current) return;

        const rawItems: MemeItem[] = Array.isArray(res)
          ? res
          : (res as any)?.data || [];
        const items = normalizeExploreItems(rawItems);
        const nextHasMore =
          typeof (res as any)?.meta?.hasNextPage === 'boolean'
            ? (res as any).meta.hasNextPage
            : items.length >= EXPLORE_PAGE_SIZE;

        const shouldReset =
          Boolean(options?.reset) ||
          Boolean(effectiveTags) ||
          pageRef.current <= 1 ||
          cachedExploreMemes.length === 0;

        if (shouldReset) {
          if (!effectiveTags) {
            cachedExploreMemes = items;
            cachedExplorePage = 1;
            cachedExploreHasMore = nextHasMore;
          }
          pageRef.current = 1;
          hasMoreRef.current = nextHasMore;
          setHasMore(nextHasMore);
          setMemes(items);

          const avgMap: Record<string, number> = {};
          const userMap: Record<string, number> = {};
          for (const m of items) {
            avgMap[m.id] = typeof m.rating === 'number' ? m.rating : 0;
            userMap[m.id] =
              typeof (m as any).userRating === 'number'
                ? (m as any).userRating
                : 0;
          }
          setRatingsMap(avgMap);
          setUserRatingsMap(userMap);
        } else {
          const page1Map = new Map(items.map((m) => [m.id, m]));
          const newFront = items.filter(
            (m) => !cachedExploreMemes.some((existing) => existing.id === m.id)
          );
          const updatedTail = cachedExploreMemes.map(
            (existing) => page1Map.get(existing.id) || existing
          );
          const merged = [...newFront, ...updatedTail];

          cachedExploreMemes = merged;
          setMemes(merged);

          setRatingsMap((prev) => {
            const next = { ...prev };
            for (const m of items) {
              next[m.id] = typeof m.rating === 'number' ? m.rating : 0;
            }
            return next;
          });
          setUserRatingsMap((prev) => {
            const next = { ...prev };
            for (const m of items) {
              next[m.id] =
                typeof (m as any).userRating === 'number'
                  ? (m as any).userRating
                  : 0;
            }
            return next;
          });
        }

        setLoadError(null);
        setLoadMoreError(null);
      } catch (err: any) {
        if (seq !== fetchSeqRef.current) return;
        console.warn('Explore live memes error:', err);
        setLoadError(err?.message || 'Sunucuya bağlanılamadı.');
      } finally {
        if (seq === fetchSeqRef.current) {
          isInitialLoadingRef.current = false;
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  const loadMoreMemes = useCallback(async () => {
    if (
      isLoadingMoreRef.current ||
      isInitialLoadingRef.current ||
      !hasMoreRef.current
    ) {
      return;
    }

    const requestTags = activeTagsParamRef.current;
    const seq = fetchSeqRef.current;
    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    const nextPage = pageRef.current + 1;
    try {
      const res = await memesApi.getExplore(
        requestTags,
        nextPage,
        EXPLORE_PAGE_SIZE,
        'trending',
        exploreSeedRef.current
      );
      if (seq !== fetchSeqRef.current) return;

      const rawItems: MemeItem[] = Array.isArray(res)
        ? res
        : (res as any)?.data || [];
      const items = normalizeExploreItems(rawItems);
      const nextHasMore =
        typeof (res as any)?.meta?.hasNextPage === 'boolean'
          ? (res as any).meta.hasNextPage
          : items.length >= EXPLORE_PAGE_SIZE;

      pageRef.current = nextPage;
      hasMoreRef.current = nextHasMore;
      setHasMore(nextHasMore);
      if (!requestTags) {
        cachedExplorePage = nextPage;
        cachedExploreHasMore = nextHasMore;
      }

      if (items.length > 0) {
        setMemes((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const uniqueNew = items.filter((m) => !existingIds.has(m.id));
          const updated = [...prev, ...uniqueNew];
          if (!requestTags) {
            cachedExploreMemes = updated;
          }
          return updated;
        });

        setRatingsMap((prev) => {
          const next = { ...prev };
          for (const m of items) {
            next[m.id] = typeof m.rating === 'number' ? m.rating : 0;
          }
          return next;
        });
        setUserRatingsMap((prev) => {
          const next = { ...prev };
          for (const m of items) {
            next[m.id] =
              typeof (m as any).userRating === 'number'
                ? (m as any).userRating
                : 0;
          }
          return next;
        });
      }
    } catch (err: any) {
      if (seq !== fetchSeqRef.current) return;
      console.warn('Explore load more error:', err);
      setLoadMoreError(err?.message || 'Daha fazla meme yüklenemedi.');
    } finally {
      isLoadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    activeTagsParamRef.current = tagsParam;
    if (!hasMountedTagsRef.current) {
      hasMountedTagsRef.current = true;
      if (!tagsParam) return;
    }

    if (!tagsParam && cachedExploreMemes.length > 0) {
      setMemes(cachedExploreMemes);
      pageRef.current = cachedExplorePage;
      hasMoreRef.current = cachedExploreHasMore;
      setHasMore(cachedExploreHasMore);
      setIsLoading(false);
      loadLiveMemes({ tags: undefined });
      return;
    }

    setIsLoading(true);
    loadLiveMemes({ reset: true, tags: tagsParam });
  }, [tagsParam, loadLiveMemes]);

  useEffect(() => {
    if (pendingFadeInRef.current && !isLoading) {
      pendingFadeInRef.current = false;
      requestAnimationFrame(() => {
        Animated.timing(feedTransitionAnim, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
    }
  }, [tagsParam, isLoading, memes, feedTransitionAnim]);

  useFocusEffect(
    useCallback(() => {
      loadLiveMemes();
    }, [loadLiveMemes])
  );

  const onRefresh = useCallback(() => {
    const nextSeed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    cachedExploreSeed = nextSeed;
    exploreSeedRef.current = nextSeed;
    cachedReelsIndex = 0;
    setReelsIndexState(0);
    setIsRefreshing(true);
    loadLiveMemes({ reset: true });
  }, [loadLiveMemes]);

  // Measure real aspect ratio once per meme without an explicit aspectRatio
  useEffect(() => {
    memes.forEach((meme) => {
      if (
        !meme.aspectRatio &&
        !measuringIdsRef.current.has(meme.id) &&
        meme.imageUrl &&
        meme.mediaType !== 'video'
      ) {
        measuringIdsRef.current.add(meme.id);
        Image.getSize(
          meme.imageUrl,
          (w, h) => {
            if (w > 0 && h > 0) {
              setMeasuredRatios((prev) =>
                prev[meme.id] ? prev : { ...prev, [meme.id]: w / h }
              );
            }
          },
          () => {
            // Ignore measurement error, fallback ratio is used
          }
        );
      }
    });
  }, [memes]);

  // Fallback tags sorted by frequency from loaded memes (used if popular-tags endpoint is offline)
  const fallbackTagsByFrequency = useMemo(() => {
    const counts = new Map<string, number>();
    for (const meme of memes) {
      for (const t of meme.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [memes]);

  // Filtered memes according to multi-selected tags, moderation filters, and fuzzy search input
  const filteredMemes = useMemo(() => {
    const visiblePool = memes.filter((meme) => {
      if (moderationState.hiddenMemeIds.includes(meme.id)) return false;
      const author = (meme.uploaderNickname || '').trim().toLowerCase();
      if (author && moderationState.blockedUsernames.includes(author)) return false;
      return true;
    });

    const cleanQuery = filterQuery.trim();
    const baseFiltered = cleanQuery
      ? rankMemesByQuery(visiblePool, cleanQuery, (meme) => ({
          title: meme.title,
          tags: meme.tags,
          uploaderUsername: meme.uploaderNickname,
        }))
      : visiblePool;

    if (selectedTags.length === 0) {
      return baseFiltered;
    }

    // Score each meme by how many of the selectedTags it contains
    const scored = baseFiltered
      .map((meme) => {
        const matchCount = selectedTags.filter((selTag) =>
          meme.tags.some((t) => t.toLowerCase() === selTag.toLowerCase())
        ).length;
        return { meme, matchCount };
      })
      .filter((item) => item.matchCount > 0);

    // If any memes match ALL selected tags, narrow down to them; otherwise show all matching memes sorted by match count
    const exactAllMatches = scored.filter(
      (item) => item.matchCount === selectedTags.length
    );
    const resultList = exactAllMatches.length > 0 ? exactAllMatches : scored;

    return resultList
      .sort((a, b) => b.matchCount - a.matchCount)
      .map((item) => item.meme);
  }, [selectedTags, filterQuery, memes, moderationState]);

  // Calculate Pinterest-style 2-column staggered Masonry chunks for virtualized FlatList
  const FEED_AD_INTERVAL = 10;
  const masonryChunks = useMemo(() => {
    const colWidth = 170;
    const adsEnabled = !isAdmin && isAdsAvailable();
    const chunks: MasonryChunk[] = [];

    let left: { meme: MemeItem; cardHeight: number }[] = [];
    let right: { meme: MemeItem; cardHeight: number }[] = [];
    let leftTotalHeight = 0;
    let rightTotalHeight = 0;
    let countInChunk = 0;

    filteredMemes.forEach((meme, idx) => {
      const ratio =
        meme.aspectRatio ||
        measuredRatios[meme.id] ||
        FALLBACK_RATIOS[idx % FALLBACK_RATIOS.length];

      const rawHeight = Math.round(colWidth / ratio);
      const cardHeight = Math.max(125, Math.min(265, rawHeight));
      const totalPinHeight = cardHeight + PIN_OVERHEAD;

      if (leftTotalHeight <= rightTotalHeight) {
        left.push({ meme, cardHeight });
        leftTotalHeight += totalPinHeight;
      } else {
        right.push({ meme, cardHeight });
        rightTotalHeight += totalPinHeight;
      }
      countInChunk += 1;

      const hasMoreItems = idx < filteredMemes.length - 1;
      if (hasMoreItems && countInChunk >= FEED_AD_INTERVAL) {
        const isBalanced = Math.abs(leftTotalHeight - rightTotalHeight) <= 60;
        const reachedHardCap = countInChunk >= FEED_AD_INTERVAL + 5;
        if (isBalanced || reachedHardCap) {
          const balanced = balanceChunkColumns(
            left,
            right,
            leftTotalHeight,
            rightTotalHeight,
          );
          chunks.push({
            id: left[0]?.meme.id || right[0]?.meme.id || `chunk-${chunks.length}`,
            leftColumn: left,
            rightColumn: right,
            leftTotalHeight: balanced.leftTotalHeight,
            rightTotalHeight: balanced.rightTotalHeight,
            showAdAfter: adsEnabled,
          });
          left = [];
          right = [];
          leftTotalHeight = 0;
          rightTotalHeight = 0;
          countInChunk = 0;
        }
      }
    });

    if (left.length > 0 || right.length > 0) {
      chunks.push({
        id: left[0]?.meme.id || right[0]?.meme.id || `chunk-${chunks.length}`,
        leftColumn: left,
        rightColumn: right,
        leftTotalHeight,
        rightTotalHeight,
        showAdAfter: false,
      });
    }

    return chunks;
  }, [filteredMemes, measuredRatios, isAdmin]);

  const paginationSkeletons = useMemo(() => {
    if (!isLoadingMore || masonryChunks.length === 0) {
      return { left: [] as { key: string; height: number; titleWidth: `${number}%` }[], right: [] as { key: string; height: number; titleWidth: `${number}%` }[] };
    }

    const lastChunk = masonryChunks[masonryChunks.length - 1];
    let lH = lastChunk.leftTotalHeight;
    let rH = lastChunk.rightTotalHeight;

    const left: { key: string; height: number; titleWidth: `${number}%` }[] = [];
    const right: { key: string; height: number; titleWidth: `${number}%` }[] = [];

    const heights = [165, 195, 145, 180];
    heights.forEach((h, idx) => {
      if (lH <= rH) {
        left.push({ key: `pag-sk-l-${idx}`, height: h, titleWidth: '76%' });
        lH += h + PIN_OVERHEAD;
      } else {
        right.push({ key: `pag-sk-r-${idx}`, height: h, titleWidth: '68%' });
        rH += h + PIN_OVERHEAD;
      }
    });

    const diff = Math.abs(lH - rH);
    if (diff > 90) {
      const balanceHeight = Math.max(125, Math.min(200, Math.round(diff - PIN_OVERHEAD)));
      if (lH <= rH) {
        left.push({ key: 'pag-sk-l-balance', height: balanceHeight, titleWidth: '72%' });
      } else {
        right.push({ key: 'pag-sk-r-balance', height: balanceHeight, titleWidth: '72%' });
      }
    }

    return { left, right };
  }, [isLoadingMore, masonryChunks]);

  const handleRateMeme = async (memeId: string, newRating: number) => {
    const prevUserRating = userRatingsMap[memeId] ?? 0;
    setUserRatingsMap((prev) => ({
      ...prev,
      [memeId]: newRating,
    }));

    try {
      const res = await memesApi.rateMeme(memeId, newRating);
      if (res && typeof res.rating === 'number') {
        setRatingsMap((prev) => ({
          ...prev,
          [memeId]: res.rating,
        }));
        setMemes((prev) =>
          prev.map((m) =>
            m.id === memeId
              ? {
                  ...m,
                  rating: res.rating,
                  ratingCount:
                    typeof res.ratingCount === 'number' ? res.ratingCount : m.ratingCount,
                }
              : m
          )
        );
        setActiveMeme((prev) =>
          prev && prev.id === memeId
            ? {
                ...prev,
                rating: res.rating,
                ratingCount:
                  typeof res.ratingCount === 'number' ? res.ratingCount : prev.ratingCount,
              }
            : prev
        );
      }
    } catch (err: any) {
      console.warn('API rating error:', err);
      setUserRatingsMap((prev) => ({
        ...prev,
        [memeId]: prevUserRating,
      }));
      Alert.alert(
        'Puan Kaydedilemedi',
        err?.message || 'Lütfen oturumunuzu veya internet bağlantınızı kontrol edin.'
      );
    }
  };

  const handleOpenMemeDetail = useCallback((meme: MemeItem) => {
    trackMemeDetailOpenAndMaybeShowAd(() => {
      setActiveMeme(meme);
      setDetailModalVisible(true);
    });
  }, []);

  const handleRandomMeme = () => {
    const pool = filteredMemes.length > 1 ? filteredMemes : memes;
    if (pool.length === 0) return;
    const candidates = activeMeme ? pool.filter((m) => m.id !== activeMeme.id) : pool;
    const nextMeme =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : pool[0];
    if (nextMeme) {
      setActiveMeme(nextMeme);
      setDetailModalVisible(true);
    }
  };

  const handleSearchSubmit = () => {
    if (filterQuery.trim()) {
      onSearchTagOrQuery(filterQuery.trim());
    }
  };

  const handleToggleTagFilter = (tag: string) => {
    const exists = selectedTags.some((t) => t.toLowerCase() === tag.toLowerCase());
    const nextTags = exists
      ? selectedTags.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...selectedTags, tag];

    runTagFilterTransition(() => {
      if (nextTags.length === 0 && cachedExploreMemes.length > 0) {
        setMemes(cachedExploreMemes);
        setIsLoading(false);
      } else if (nextTags.length > 0) {
        setIsLoading(true);
      }
      setSelectedTags(nextTags);
    });
  };

  const handleClearTags = useCallback(() => {
    runTagFilterTransition(() => {
      if (cachedExploreMemes.length > 0) {
        setMemes(cachedExploreMemes);
        setIsLoading(false);
      }
      setSelectedTags([]);
    });
  }, [runTagFilterTransition]);

  const handleShareMeme = async (memeToShare: MemeItem | null = activeMeme) => {
    if (!memeToShare) return;
    try {
      const tagText =
        memeToShare.tags && memeToShare.tags.length > 0
          ? memeToShare.tags.map((t) => `#${t}`).join(' ')
          : '';
      const shareCaption = `${memeToShare.title} 😂 ${tagText}`.trim();

      const isLocalFile =
        Platform.OS !== 'web' &&
        (memeToShare.imageUrl.startsWith('file://') ||
          memeToShare.imageUrl.startsWith('content://'));

      if (isLocalFile) {
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(memeToShare.imageUrl, {
            dialogTitle: `${memeToShare.title} - Paylaş`,
          });
          return;
        }
      }

      if (
        Platform.OS === 'web' &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function'
      ) {
        await navigator.share({
          title: memeToShare.title,
          text: shareCaption,
          url: memeToShare.imageUrl,
        });
        return;
      }

      await Share.share(
        {
          title: memeToShare.title,
          message:
            Platform.OS === 'ios'
              ? shareCaption
              : `${shareCaption}\n${memeToShare.imageUrl}`,
          url: memeToShare.imageUrl,
        },
        {
          dialogTitle: `${memeToShare.title} - Paylaş`,
          subject: memeToShare.title,
        }
      );
    } catch {
      Alert.alert('Paylaşım', 'Paylaşım ekranı açılamadı.');
    }
  };

  const handleOpenReportModal = (memeTarget: MemeItem | null = activeMeme) => {
    if (!memeTarget) return;
    setActiveMeme(memeTarget);
    setSelectedReason('');
    setReportDescription('');
    setReportError(null);
    setDetailModalVisible(false);
    setReportModalVisible(true);
  };

  const handleSubmitReport = async () => {
    if (!activeMeme) return;
    if (!selectedReason) {
      setReportError('Lütfen bir rapor sebebi seçin.');
      return;
    }
    if (!reportDescription.trim()) {
      setReportError('Lütfen kısaca bir açıklama girin.');
      return;
    }

    try {
      await reportsApi.create(activeMeme.id, selectedReason, reportDescription.trim());
      await hideMemeId(
        activeMeme.id,
        activeMeme.title,
        activeMeme.thumbnailUrl || activeMeme.imageUrl,
        activeMeme.mediaType === 'video' ? 'video' : 'image'
      );
      setReportModalVisible(false);
      setDetailModalVisible(false);
      const msg = `"${activeMeme.title}" başlıklı meme "${selectedReason}" sebebiyle bildirildi, akışınızdan kaldırıldı ve 24 saat içinde incelenecektir. 🛡️`;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        setTimeout(() => window.alert(msg), 150);
      } else {
        Alert.alert('Rapor Gönderildi', msg);
      }
    } catch (err: any) {
      setReportError(err?.message || 'Rapor gönderilemedi. Lütfen tekrar deneyin.');
    }
  };

  const handleOpenTagSuggestModal = (memeTarget: MemeItem | null = activeMeme) => {
    if (!memeTarget) return;
    setActiveMeme(memeTarget);
    setSuggestTagInput('');
    setSuggestedTagsList([]);
    setSuggestTagError(null);
    setDetailModalVisible(false);
    setTagSuggestModalVisible(true);
  };

  const handleAddSuggestedTag = () => {
    if (!activeMeme) return;
    const cleaned = suggestTagInput.replace(/#/g, '').trim();
    if (!cleaned) return;
    const parts = cleaned
      .split(/[\s,]+/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (parts.length === 0) return;

    setSuggestedTagsList((prev) => {
      const next = [...prev];
      for (const part of parts) {
        const alreadyInMeme = (activeMeme.tags || []).some(
          (t) => t.toLowerCase() === part.toLowerCase()
        );
        const alreadyInSuggestions = next.some(
          (t) => t.toLowerCase() === part.toLowerCase()
        );
        if (!alreadyInMeme && !alreadyInSuggestions) {
          next.push(part);
        }
      }
      return next;
    });

    setSuggestTagInput('');
    setSuggestTagError(null);
  };

  const handleRemoveSuggestedTag = (tagToRemove: string) => {
    setSuggestedTagsList((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSubmitTagSuggestions = async () => {
    if (!activeMeme) return;
    const pending = suggestTagInput.replace(/#/g, '').trim();
    const finalTags = [...suggestedTagsList];

    if (pending) {
      const pendingParts = pending
        .split(/[\s,]+/)
        .map((p) => p.trim())
        .filter(Boolean);
      for (const part of pendingParts) {
        if (
          !finalTags.some((t) => t.toLowerCase() === part.toLowerCase()) &&
          !(activeMeme.tags || []).some(
            (t) => t.toLowerCase() === part.toLowerCase()
          )
        ) {
          finalTags.push(part);
        }
      }
    }

    if (finalTags.length === 0) {
      setSuggestTagError('Lütfen en az bir yeni etiket önerisi ekleyin.');
      return;
    }

    const succeeded: string[] = [];
    const failed: { tag: string; reason: string }[] = [];

    for (const tag of finalTags) {
      try {
        await memesApi.suggestTag(activeMeme.id, tag);
        succeeded.push(tag);
      } catch (err: any) {
        failed.push({
          tag,
          reason: err?.message || 'Etiket gönderilemedi.',
        });
      }
    }

    if (succeeded.length === 0) {
      setSuggestTagError(
        failed[0]?.reason || 'Etiket önerisi gönderilemedi.'
      );
      return;
    }

    setTagSuggestModalVisible(false);
    setSuggestTagInput('');
    setSuggestedTagsList([]);
    setSuggestTagError(null);

    const formattedTags = succeeded.map((t) => `#${t}`).join(', ');
    let msg = `Önerdiğiniz etiketler (${formattedTags}) incelenmek üzere gönderildi. Sistem tarafından onaylandığında meme'e dahil edilecektir! ✨`;
    if (failed.length > 0) {
      const failedText = failed
        .map((f) => `#${f.tag} (${f.reason})`)
        .join(', ');
      msg += `\n\nGönderilemeyenler: ${failedText}`;
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      setTimeout(() => window.alert(msg), 150);
    } else {
      Alert.alert('Etiket Önerisi Alındı', msg);
    }
  };

  const uploaderHandle = `@${activeMeme?.uploaderNickname || 'anonim'}`;
  const activeMemeRating = activeMeme
    ? (userRatingsMap[activeMeme.id] ?? (activeMeme as any).userRating ?? 0)
    : 0;

  const maxDetailMediaWidth = Math.min(windowWidth - 40, 350) - 38;
  const activeMemeRatio = activeMeme
    ? measuredRatios[activeMeme.id] || activeMeme.aspectRatio || 1
    : 1;
  const maxDetailMediaHeight = Math.max(
    200,
    windowHeight - insets.top - insets.bottom - 240
  );
  let detailMediaWidth = maxDetailMediaWidth;
  let detailMediaHeight = Math.round(detailMediaWidth / Math.max(activeMemeRatio, 0.2));
  if (detailMediaHeight > maxDetailMediaHeight) {
    detailMediaHeight = maxDetailMediaHeight;
    detailMediaWidth = Math.max(
      120,
      Math.round(detailMediaHeight * Math.max(activeMemeRatio, 0.2))
    );
  }

  const showInitialSkeleton = isLoading && memes.length === 0;
  const showInitialError = Boolean(loadError && memes.length === 0);
  const feedData = showInitialSkeleton || showInitialError ? [] : masonryChunks;

  const listHeaderElement = (
    <>
      {/* Compact Single-Row Top Header: Back Button + Search Input + Random Roll */}
      <View style={styles.headerTopRow}>
        <Pressable onPress={onBackToHome} style={styles.backBtn}>
          <CartoonCornerGloss size="sm" top={2.5} left={3} />
          <ArrowLeft size={20} color="#000000" strokeWidth={3} />
        </Pressable>

        <View style={styles.searchInputFlex}>
          <CartoonSearchInput
            compact
            value={filterQuery}
            onChangeText={setFilterQuery}
            placeholder="Meme veya etiket ara..."
            returnKeyType="search"
            onSubmitEditing={handleSearchSubmit}
            rightElement={
              <View style={styles.searchRight}>
                {filterQuery.length > 0 && (
                  <Pressable
                    onPress={() => setFilterQuery('')}
                    style={styles.clearBtn}
                  >
                    <X size={14} color="#000000" strokeWidth={2.5} />
                  </Pressable>
                )}
                <Pressable
                  onPress={handleSearchSubmit}
                  style={styles.searchIconBtn}
                >
                  <CartoonCornerGloss size="xs" top={2} left={2} />
                  <Search size={14} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>
            }
          />
        </View>

        <Pressable
          onPress={() => setViewMode('reels')}
          style={styles.randomBtnWrap}
          accessibilityLabel="Akış Görünümüne Geç"
        >
          <View pointerEvents="none" style={styles.randomBtnShadow} />
          <View style={[styles.randomBtnFace, { backgroundColor: CARTOON_COLORS.cyan }]}>
            <CartoonCornerGloss size="xs" top={2} left={3} />
            <Clapperboard size={17} color="#000000" strokeWidth={2.7} />
          </View>
        </Pressable>

        <Pressable
          onPress={handleRandomMeme}
          style={styles.randomBtnWrap}
          accessibilityLabel="Rastgele Meme"
        >
          <View pointerEvents="none" style={styles.randomBtnShadow} />
          <View style={styles.randomBtnFace}>
            <CartoonCornerGloss size="xs" top={2} left={3} />
            <Shuffle size={17} color="#000000" strokeWidth={2.8} />
          </View>
        </Pressable>
      </View>

      {/* Multi-Select Popular #Tag Chips (shared component with SearchHomeScreen) */}
      <PopularTagsBar
        limit={20}
        selectedTags={selectedTags}
        onClearSelected={handleClearTags}
        onPressTag={handleToggleTagFilter}
        extraTags={fallbackTagsByFrequency}
        badgeHeight={38}
        style={styles.memeTagsScroll}
        contentContainerStyle={styles.memeTagsContainer}
      />
    </>
  );

  const listEmptyElement = showInitialSkeleton ? (
    <View style={{ paddingTop: 6, width: '100%', maxWidth: 366, alignSelf: 'center' }}>
      <MasonrySkeletonGrid theme="light" count={6} />
    </View>
  ) : showInitialError ? (
    <CartoonCard
      borderRadius={20}
      shadowOffset={4}
      bgColor="#FEE2E2"
      style={styles.emptyStateWrapper}
      contentStyle={styles.emptyStateCard}
    >
      <Text style={styles.emptyStateTitle}>Bağlantı Hatası</Text>
      <Text style={styles.emptyStateDesc}>{loadError}</Text>
      <CartoonButton
        label="Tekrar Dene"
        onPress={() => {
          setIsLoading(true);
          loadLiveMemes();
        }}
        bgColor={CARTOON_COLORS.yellow}
        borderRadius={16}
        shadowSize={3}
        style={{ alignSelf: 'center', marginTop: 10, marginBottom: 6 }}
        faceStyle={{
          height: 40,
          paddingVertical: 0,
          paddingHorizontal: 16,
          borderWidth: 2.5,
        }}
      />
    </CartoonCard>
  ) : (
    <CartoonCard
      borderRadius={20}
      shadowOffset={4}
      bgColor={CARTOON_COLORS.pastelYellow}
      style={styles.emptyStateWrapper}
      contentStyle={styles.emptyStateCard}
    >
      <Text style={styles.emptyStateTitle}>
        Bu filtrede henüz meme yok!
      </Text>
      <Text style={styles.emptyStateDesc}>
        İlk ekleyen sen olmak ister misin?
      </Text>
      <CartoonButton
        label="Yeni Meme Ekle"
        onPress={() =>
          onOpenAddMeme(selectedTags[0] || filterQuery || '')
        }
        bgColor={CARTOON_COLORS.green}
        icon={<Plus size={16} color="#000000" strokeWidth={3} />}
        borderRadius={16}
        shadowSize={3}
        style={{ alignSelf: 'center', marginTop: 10, marginBottom: 6 }}
        faceStyle={{
          height: 40,
          paddingVertical: 0,
          paddingHorizontal: 16,
          borderWidth: 2.5,
        }}
      />
      {hasMore && (selectedTags.length > 0 || filterQuery.trim().length > 0) && (
        <CartoonButton
          label={isLoadingMore ? 'Yükleniyor...' : 'Daha Fazla Meme Yükle'}
          onPress={loadMoreMemes}
          bgColor={CARTOON_COLORS.yellow}
          borderRadius={16}
          shadowSize={3}
          style={{ alignSelf: 'center', marginTop: 6, marginBottom: 4 }}
          faceStyle={{
            height: 38,
            paddingVertical: 0,
            paddingHorizontal: 14,
            borderWidth: 2.5,
          }}
        />
      )}
    </CartoonCard>
  );

  const listFooterElement =
    filteredMemes.length > 0 && (loadMoreError || !hasMore) ? (
      <View style={styles.paginationFooter}>
        {loadMoreError ? (
          <View style={styles.paginationErrorBox}>
            <Text style={styles.paginationText}>{loadMoreError}</Text>
            <CartoonButton
              label="Tekrar Dene"
              onPress={() => {
                setLoadMoreError(null);
                loadMoreMemes();
              }}
              bgColor={CARTOON_COLORS.yellow}
              borderRadius={14}
              shadowSize={3}
              style={{ alignSelf: 'center', marginTop: 8 }}
              faceStyle={{
                height: 36,
                paddingVertical: 0,
                paddingHorizontal: 16,
                borderWidth: 2.5,
              }}
            />
          </View>
        ) : (
          <Text style={styles.paginationEndText}>Tüm memeleri gördün! 🎉</Text>
        )}
      </View>
    ) : null;

  const renderChunkItem = useCallback(
    ({ item, index }: { item: MasonryChunk; index: number }) => {
      const isLastChunk = index === masonryChunks.length - 1;
      return (
        <ExploreMasonryChunkRow
          chunk={item}
          ratingsMap={ratingsMap}
          onPressMeme={handleOpenMemeDetail}
          leftSkeletons={isLastChunk ? paginationSkeletons.left : undefined}
          rightSkeletons={isLastChunk ? paginationSkeletons.right : undefined}
        />
      );
    },
    [masonryChunks.length, ratingsMap, handleOpenMemeDetail, paginationSkeletons]
  );

  const isOverlayModalOpen =
    reportModalVisible ||
    tagSuggestModalVisible ||
    Boolean(adminEditTarget) ||
    Boolean(adminDeleteTarget);

  return (
    <View
      style={[
        styles.safeArea,
        viewMode === 'reels'
          ? { backgroundColor: '#0B0F19', paddingTop: 0 }
          : { paddingTop: topInset },
      ]}
    >
      {viewMode === 'reels' ? (
        <Animated.View
          style={{
            flex: 1,
            opacity: feedTransitionAnim,
            transform: [
              {
                translateY: feedTransitionAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          }}
        >
          <ExploreReelsFeed
            memes={filteredMemes}
            isLoading={isLoading}
            isRefreshing={isRefreshing}
            isLoadingMore={isLoadingMore}
            loadError={loadError}
            onRefresh={onRefresh}
            onLoadMore={loadMoreMemes}
            onRetry={() => {
              setIsLoading(true);
              loadLiveMemes();
            }}
            ratingsMap={ratingsMap}
            userRatingsMap={userRatingsMap}
            savedMemeIds={savedMemeIds}
            isAdmin={isAdmin}
            isOverlayModalOpen={isOverlayModalOpen || !isFocused}
            topInset={topInset}
            filterQuery={filterQuery}
            selectedTags={selectedTags}
            fallbackTags={fallbackTagsByFrequency}
            onChangeFilterQuery={setFilterQuery}
            onSubmitSearch={handleSearchSubmit}
            onToggleTag={handleToggleTagFilter}
            onClearTags={handleClearTags}
            onBackToHome={onBackToHome}
            onSwitchToGrid={() => setViewMode('grid')}
            onOpenAddMeme={() =>
              onOpenAddMeme(selectedTags[0] || filterQuery || '')
            }
            onRate={handleRateMeme}
            onToggleSave={(id) => onToggleSaveMeme && onToggleSaveMeme(id)}
            onShare={handleShareMeme}
            onOpenReport={handleOpenReportModal}
            onOpenTagSuggest={handleOpenTagSuggestModal}
            onOpenUserProfile={onOpenUserProfile}
            onAdminEdit={(m) => setAdminEditTarget(m)}
            onAdminDelete={(m) => setAdminDeleteTarget(m)}
            initialIndex={reelsIndex}
            onActiveIndexChange={handleReelsIndexChange}
          />
        </Animated.View>
      ) : (
        <View style={styles.gridWrap}>
          <Animated.View
            style={{
              flex: 1,
              opacity: feedTransitionAnim,
              transform: [
                {
                  translateY: feedTransitionAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [24, 0],
                  }),
                },
              ],
            }}
          >
            <FlatList
              data={feedData}
              keyExtractor={(item) => item.id}
              renderItem={renderChunkItem}
              ListEmptyComponent={listEmptyElement}
              ListFooterComponent={listFooterElement ?? undefined}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingTop: gridHeaderHeight + 4 },
              ]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onScroll={handleGridScroll}
              scrollEventThrottle={16}
              initialNumToRender={2}
              maxToRenderPerBatch={2}
              windowSize={5}
              updateCellsBatchingPeriod={50}
              removeClippedSubviews={Platform.OS === 'android'}
              onEndReached={() => {
                if (!loadMoreError && filteredMemes.length > 0) {
                  loadMoreMemes();
                }
              }}
              onEndReachedThreshold={0.8}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={onRefresh}
                  progressViewOffset={gridHeaderHeight}
                  tintColor={CARTOON_COLORS.orange}
                  colors={[CARTOON_COLORS.orange]}
                />
              }
            />
          </Animated.View>
          <Animated.View
            style={[
              styles.floatingGridHeader,
              { transform: [{ translateY: gridHeaderTranslateY }] },
            ]}
            onLayout={(e) => {
              const h = Math.ceil(e.nativeEvent.layout.height);
              if (h > 0 && Math.abs(h - gridHeaderHeight) > 1) {
                setGridHeaderHeight(h);
              }
            }}
          >
            {listHeaderElement}
          </Animated.View>
        </View>
      )}

      {/* Compact Cartoon Meme Detail Popup Modal */}
      <ExploreDetailModal
        visible={detailModalVisible}
        meme={activeMeme}
        uploaderHandle={uploaderHandle}
        userRating={activeMemeRating}
        isSaved={Boolean(activeMeme && savedMemeIds.includes(activeMeme.id))}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        mediaWidth={detailMediaWidth}
        mediaHeight={detailMediaHeight}
        maxMediaHeight={maxDetailMediaHeight}
        onClose={() => setDetailModalVisible(false)}
        onOpenFullscreen={() => {
          setDetailModalVisible(false);
          setFullscreenVisible(true);
        }}
        onOpenReport={handleOpenReportModal}
        onRate={handleRateMeme}
        onToggleSave={(id) => onToggleSaveMeme && onToggleSaveMeme(id)}
        onShare={handleShareMeme}
        onSelectTag={(tag) => {
          setDetailModalVisible(false);
          handleToggleTagFilter(tag);
        }}
        onOpenTagSuggest={handleOpenTagSuggestModal}
        onMeasureRatio={(memeId, ratio) =>
          setMeasuredRatios((prev) =>
            prev[memeId] ? prev : { ...prev, [memeId]: ratio }
          )
        }
        onPressUploader={onOpenUserProfile}
        initialSlideIndex={detailSlideIndex}
        onSlideChange={setDetailSlideIndex}
        isAdmin={isAdmin}
        onAdminEdit={(m) => setAdminEditTarget(m)}
        onAdminDelete={(m) => setAdminDeleteTarget(m)}
      />

      {/* Full-Screen Meme Lightbox Popup Modal */}
      <ExploreFullscreenModal
        visible={fullscreenVisible}
        meme={activeMeme}
        uploaderHandle={uploaderHandle}
        isSaved={Boolean(activeMeme && savedMemeIds.includes(activeMeme.id))}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        windowHeight={windowHeight}
        onClose={() => setFullscreenVisible(false)}
        onSelectTag={(tag) => {
          setFullscreenVisible(false);
          handleToggleTagFilter(tag);
        }}
        onOpenTagSuggest={(m) => {
          setFullscreenVisible(false);
          handleOpenTagSuggestModal(m);
        }}
        onToggleSave={(id) => onToggleSaveMeme && onToggleSaveMeme(id)}
        onOpenReport={(m) => {
          setFullscreenVisible(false);
          handleOpenReportModal(m);
        }}
        onShare={handleShareMeme}
        onPressUploader={onOpenUserProfile}
        initialSlideIndex={detailSlideIndex}
        onSlideChange={setDetailSlideIndex}
        isAdmin={isAdmin}
      />

      {/* Report Meme Modal */}
      <ExploreReportModal
        visible={reportModalVisible}
        memeTitle={activeMeme?.title || ''}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        selectedReason={selectedReason}
        description={reportDescription}
        error={reportError}
        onSelectReason={(reason) => {
          setSelectedReason(reason);
          setReportError(null);
        }}
        onChangeDescription={(val) => {
          setReportDescription(val);
          setReportError(null);
        }}
        onClose={() => setReportModalVisible(false)}
        onSubmit={handleSubmitReport}
      />

      {/* Suggest Tag Modal */}
      <ExploreTagSuggestModal
        visible={tagSuggestModalVisible}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        suggestedTags={suggestedTagsList}
        tagInput={suggestTagInput}
        error={suggestTagError}
        onChangeTagInput={(val) => {
          setSuggestTagInput(val);
          setSuggestTagError(null);
        }}
        onAddTag={handleAddSuggestedTag}
        onRemoveTag={handleRemoveSuggestedTag}
        onClose={() => setTagSuggestModalVisible(false)}
        onSubmit={handleSubmitTagSuggestions}
      />

      {/* Cartoon 3D Bottom Navigation Bar with activeTab="explore" */}
      <BottomNavBar activeTab="explore" onTabPress={onTabPress} isAdmin={isAdmin} />

      <AdminQuickModerateModals
        editTarget={adminEditTarget}
        deleteTarget={adminDeleteTarget}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        onCloseEdit={() => setAdminEditTarget(null)}
        onCloseDelete={() => setAdminDeleteTarget(null)}
        onMemeUpdated={(memeId, updated) => {
          setMemes((prev) => {
            const next = prev.map((m) =>
              m.id === memeId ? { ...m, title: updated.title, tags: updated.tags } : m
            );
            cachedExploreMemes = next;
            return next;
          });
          setActiveMeme((prev) =>
            prev && prev.id === memeId
              ? { ...prev, title: updated.title, tags: updated.tags }
              : prev
          );
        }}
        onMemeDeleted={(memeId) => {
          setMemes((prev) => {
            const next = prev.filter((m) => m.id !== memeId);
            cachedExploreMemes = next;
            return next;
          });
          setActiveMeme((prev) => (prev && prev.id === memeId ? null : prev));
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFDF7',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 120,
  },
  gridWrap: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  floatingGridHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: '#FFFDF7',
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  chunkRowWrap: {
    width: '100%',
    alignItems: 'center',
  },
  headerTopRow: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    flexShrink: 0,
  },
  searchInputFlex: {
    flex: 1,
  },
  randomBtnWrap: {
    width: 38,
    height: 38,
    position: 'relative',
    flexShrink: 0,
  },
  randomBtnShadow: {
    position: 'absolute',
    top: 2.5,
    left: 2.5,
    right: -2.5,
    bottom: -2.5,
    borderRadius: 19,
    backgroundColor: '#000000',
  },
  randomBtnFace: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  searchRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: CARTOON_COLORS.pastelPink,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memeTagsScroll: {
    width: '100%',
    maxWidth: 366,
    alignSelf: 'center',
    flexGrow: 0,
    marginBottom: 10,
  },
  memeTagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
    paddingVertical: 3,
  },
  masonryContainer: {
    width: '100%',
    maxWidth: 366,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  masonryColumn: {
    flex: 1,
    flexDirection: 'column',
  },
  emptyStateWrapper: {
    width: '100%',
    maxWidth: 366,
    alignSelf: 'center',
    marginVertical: 10,
  },
  emptyStateCard: {
    padding: 20,
    alignItems: 'center',
  },
  emptyStateTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 17,
    color: '#000000',
    textAlign: 'center',
  },
  emptyStateDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13.5,
    color: '#334155',
    textAlign: 'center',
    marginTop: 4,
  },
  paginationFooter: {
    width: '100%',
    maxWidth: 366,
    alignSelf: 'center',
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationErrorBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  paginationText: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
  },
  paginationEndText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#64748B',
    textAlign: 'center',
  },
});
