import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  FlatList,
  LayoutChangeEvent,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  ArrowLeft,
  Bookmark,
  LayoutGrid,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Share2,
  Shuffle,
  Tag,
  Trash2,
  X,
} from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonButton,
  CartoonCard,
  CartoonCornerGloss,
  CartoonSearchInput,
} from '../cartoon/CartoonUI';
import { PopularTagsBar } from '../cartoon/PopularTagsBar';
import { MemeMediaCarousel } from '../cartoon/MemeMediaCarousel';
import { StarRating } from '../StarRating';
import { MemeSafetyMenu } from '../safety/MemeSafetyMenu';
import { ReelsFeedAdSlide } from '../ads/ReelsFeedAdSlide';
import { blockUsername, hideMemeId } from '../../services/moderationStore';
import { MemeItem } from '../../types/meme';

type ReelsFeedEntry =
  | { type: 'meme'; key: string; meme: MemeItem }
  | { type: 'ad'; key: string; adSlot: number };

const STAR_SVG_PATH =
  'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';

const STAR_FILL_RATIOS = [0, 0.28, 0.43, 0.57, 0.72, 1];

const REELS_TAG_PALETTE = [
  CARTOON_COLORS.pastelYellow,
  CARTOON_COLORS.pastelBlue,
  CARTOON_COLORS.pastelPink,
  CARTOON_COLORS.pastelGreen,
  CARTOON_COLORS.pastelPurple,
];

const ProportionalStarIcon: React.FC<{
  size: number;
  rating: number;
}> = ({ size, rating }) => {
  const clamped = Math.max(0, Math.min(5, Math.round(rating)));
  const ratio = STAR_FILL_RATIOS[clamped] ?? 0;
  const fillWidth = Math.round(size * ratio);
  const strokeColor = clamped > 0 ? CARTOON_COLORS.yellow : '#FFFFFF';

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d={STAR_SVG_PATH}
          fill="none"
          stroke={strokeColor}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>

      {fillWidth > 0 && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: fillWidth,
            overflow: 'hidden',
          }}
        >
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
              d={STAR_SVG_PATH}
              fill={CARTOON_COLORS.yellow}
              stroke={CARTOON_COLORS.yellow}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      )}
    </View>
  );
};

export interface ExploreReelsFeedProps {
  memes: MemeItem[];
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  loadError: string | null;
  onRefresh: () => void;
  onLoadMore: () => void;
  onRetry: () => void;
  ratingsMap: Record<string, number>;
  userRatingsMap: Record<string, number>;
  savedMemeIds: string[];
  isAdmin: boolean;
  isOverlayModalOpen: boolean;
  topInset: number;
  filterQuery: string;
  selectedTags: string[];
  fallbackTags: string[];
  onChangeFilterQuery: (q: string) => void;
  onSubmitSearch: () => void;
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
  onBackToHome: () => void;
  onSwitchToGrid: () => void;
  onOpenAddMeme: () => void;
  onRate: (memeId: string, rating: number) => void;
  onToggleSave: (memeId: string) => void;
  onShare: (meme: MemeItem) => void;
  onOpenReport: (meme: MemeItem) => void;
  onOpenTagSuggest: (meme: MemeItem) => void;
  onOpenUserProfile?: (username: string) => void;
  onAdminEdit: (meme: MemeItem) => void;
  onAdminDelete: (meme: MemeItem) => void;
  initialIndex?: number;
  onActiveIndexChange?: (index: number) => void;
}

interface ReelsSlideProps {
  meme: MemeItem;
  slideWidth: number;
  slideHeight: number;
  topInset: number;
  isActive: boolean;
  isOverlayModalOpen: boolean;
  avgRating: number;
  userRating: number;
  isSaved: boolean;
  isAdmin: boolean;
  isNarrow: boolean;
  onRate: (memeId: string, rating: number) => void;
  onToggleSave: (memeId: string) => void;
  onShare: (meme: MemeItem) => void;
  onToggleTag: (tag: string) => void;
  onOpenTagSuggest: (meme: MemeItem) => void;
  onOpenSafetyMenu: (meme: MemeItem) => void;
  onOpenUserProfile?: (username: string) => void;
  onAdminEdit: (meme: MemeItem) => void;
  onAdminDelete: (meme: MemeItem) => void;
  initialIndex?: number;
  onActiveIndexChange?: (index: number) => void;
}

const ExploreReelsSlideComponent: React.FC<ReelsSlideProps> = ({
  meme,
  slideWidth,
  slideHeight,
  topInset,
  isActive,
  isOverlayModalOpen,
  avgRating,
  userRating,
  isSaved,
  isAdmin,
  isNarrow,
  onRate,
  onToggleSave,
  onShare,
  onToggleTag,
  onOpenTagSuggest,
  onOpenSafetyMenu,
  onOpenUserProfile,
  onAdminEdit,
  onAdminDelete,
}) => {
  const [ratingPickerOpen, setRatingPickerOpen] = useState(false);
  const [tagsExpanded, setTagsExpanded] = useState(false);
  const [tagsRendered, setTagsRendered] = useState(false);
  const ratingCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const starBarAnim = useRef(new Animated.Value(0)).current;
  const tagsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isActive) {
      setTagsExpanded(false);
      setTagsRendered(false);
      tagsAnim.stopAnimation();
      tagsAnim.setValue(0);
    }
  }, [isActive, meme.id, tagsAnim]);

  const handleToggleTags = useCallback(() => {
    if (!tagsExpanded) {
      setTagsExpanded(true);
      setTagsRendered(true);
      tagsAnim.stopAnimation();
      Animated.spring(tagsAnim, {
        toValue: 1,
        friction: 7.5,
        tension: 95,
        useNativeDriver: false,
      }).start();
    } else {
      setTagsExpanded(false);
      tagsAnim.stopAnimation();
      Animated.timing(tagsAnim, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) {
          setTagsRendered(false);
        }
      });
    }
  }, [tagsExpanded, tagsAnim]);

  useEffect(() => {
    return () => {
      if (ratingCloseTimerRef.current) {
        clearTimeout(ratingCloseTimerRef.current);
      }
    };
  }, []);

  const openRatingPicker = useCallback(() => {
    if (ratingCloseTimerRef.current) {
      clearTimeout(ratingCloseTimerRef.current);
    }
    setRatingPickerOpen(true);
    starBarAnim.stopAnimation();
    Animated.spring(starBarAnim, {
      toValue: 1,
      friction: 7,
      tension: 110,
      useNativeDriver: true,
    }).start();
  }, [starBarAnim]);

  const closeRatingPicker = useCallback(() => {
    if (ratingCloseTimerRef.current) {
      clearTimeout(ratingCloseTimerRef.current);
    }
    starBarAnim.stopAnimation();
    Animated.timing(starBarAnim, {
      toValue: 0,
      duration: 220,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setRatingPickerOpen(false);
      }
    });
  }, [starBarAnim]);

  const stageTop = topInset + 64;
  const stageBottom = 104;
  const mediaHeight = Math.max(240, slideHeight - stageTop - stageBottom);
  const mediaWidth = Math.min(slideWidth - 16, 430);
  const uploader = meme.uploaderNickname || 'anonim';
  const iconSize = isNarrow ? 24 : 26;
  const formattedAvgRating = Number(avgRating || 0).toFixed(1).replace('.', ',');

  return (
    <View
      style={[
        styles.slideContainer,
        { width: slideWidth, height: slideHeight },
      ]}
    >
      {/* Centered Meme Media Stage */}
      <View
        style={[
          styles.mediaStage,
          { paddingTop: stageTop, paddingBottom: stageBottom },
        ]}
      >
        <MemeMediaCarousel
          meme={meme}
          width={mediaWidth}
          height={mediaHeight}
          paused={!isActive || isOverlayModalOpen}
          autoPlay
          contentFit="contain"
          showCounterBadge
        />
      </View>

      {/* Right-Side Cartoon Action Rail */}
      <View style={styles.rightRail}>
        {ratingPickerOpen && (
          <Animated.View
            style={[
              styles.starBarFloat,
              {
                opacity: starBarAnim,
                transform: [
                  {
                    translateX: starBarAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [16, 0],
                    }),
                  },
                  {
                    scale: starBarAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.82, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <StarRating
              initialRating={userRating}
              size={isNarrow ? 19 : 22}
              onRate={(newRating) => {
                onRate(meme.id, newRating);
                if (ratingCloseTimerRef.current) {
                  clearTimeout(ratingCloseTimerRef.current);
                }
                ratingCloseTimerRef.current = setTimeout(() => {
                  closeRatingPicker();
                }, 650);
              }}
            />
          </Animated.View>
        )}

        <Pressable
          onPress={() => {
            if (ratingPickerOpen) {
              closeRatingPicker();
            } else {
              openRatingPicker();
            }
          }}
          hitSlop={6}
          style={[styles.railIconBtn, styles.railRatingBtn]}
        >
          <ProportionalStarIcon size={iconSize} rating={userRating} />
          <Text style={styles.railRatingText}>{formattedAvgRating}</Text>
        </Pressable>

        <Pressable
          onPress={() => onToggleSave(meme.id)}
          hitSlop={6}
          style={styles.railIconBtn}
        >
          <Bookmark
            size={iconSize}
            color={isSaved ? CARTOON_COLORS.cyan : '#FFFFFF'}
            fill={isSaved ? CARTOON_COLORS.cyan : 'none'}
            strokeWidth={2.4}
          />
        </Pressable>

        <Pressable
          onPress={() => onShare(meme)}
          hitSlop={6}
          style={styles.railIconBtn}
        >
          <Share2 size={iconSize} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>

        {!isAdmin && (
          <Pressable
            onPress={() => onOpenTagSuggest(meme)}
            hitSlop={6}
            style={styles.railIconBtn}
          >
            <Tag size={iconSize - 2} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        )}

        {isAdmin && (
          <>
            <Pressable
              onPress={() => onAdminEdit(meme)}
              hitSlop={6}
              style={styles.railIconBtn}
            >
              <Pencil size={iconSize - 3} color="#FFFFFF" strokeWidth={2.4} />
            </Pressable>
            <Pressable
              onPress={() => onAdminDelete(meme)}
              hitSlop={6}
              style={styles.railIconBtn}
            >
              <Trash2 size={iconSize - 3} color="#FCA5A5" strokeWidth={2.4} />
            </Pressable>
          </>
        )}

        <Pressable
          onPress={() => onOpenSafetyMenu(meme)}
          hitSlop={6}
          style={styles.railIconBtn}
        >
          <MoreVertical size={iconSize - 2} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>
      </View>

      {/* Bottom-Left Info Overlay */}
      <View style={styles.bottomInfoOverlay} pointerEvents="box-none">
        <Pressable
          onPress={() => onOpenUserProfile?.(uploader)}
          style={styles.uploaderPill}
        >
          <Text style={styles.uploaderText} numberOfLines={1}>
            @{uploader}
          </Text>
        </Pressable>

        {(() => {
          const hasTags = Boolean(meme.tags && meme.tags.length > 0);
          const baseTitle = meme.title || 'Meme';
          const displayTitle = hasTags && !tagsExpanded ? `${baseTitle}...` : baseTitle;
          return (
            <>
              <Pressable
                disabled={!hasTags}
                onPress={handleToggleTags}
                hitSlop={6}
              >
                <Text
                  style={styles.memeTitleText}
                  numberOfLines={tagsExpanded ? undefined : 2}
                >
                  {displayTitle}
                </Text>
              </Pressable>

              {hasTags && tagsRendered && (
                <Animated.View
                  style={{
                    overflow: 'hidden',
                    maxHeight: tagsAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 40],
                    }),
                    opacity: tagsAnim,
                    transform: [
                      {
                        translateY: tagsAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [6, 0],
                        }),
                      },
                    ],
                  }}
                >
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tagsRow}
                  >
                    {meme.tags!.slice(0, 6).map((t, idx) => (
                      <Pressable
                        key={`${meme.id}-${t}`}
                        onPress={() => onToggleTag(t)}
                        style={styles.tagChipWrap}
                      >
                        <View style={styles.tagChipShadow} pointerEvents="none" />
                        <View
                          style={[
                            styles.tagChip,
                            {
                              backgroundColor:
                                REELS_TAG_PALETTE[idx % REELS_TAG_PALETTE.length],
                            },
                          ]}
                        >
                          <CartoonCornerGloss size="xs" top={1.5} left={2.5} />
                          <Text style={styles.tagChipText}>#{t}</Text>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                </Animated.View>
              )}
            </>
          );
        })()}
      </View>
    </View>
  );
};

const ExploreReelsSlide = React.memo(ExploreReelsSlideComponent);

export const ExploreReelsFeed: React.FC<ExploreReelsFeedProps> = ({
  memes,
  isLoading,
  isRefreshing,
  isLoadingMore,
  loadError,
  onRefresh,
  onLoadMore,
  onRetry,
  ratingsMap,
  userRatingsMap,
  savedMemeIds,
  isAdmin,
  isOverlayModalOpen,
  topInset,
  filterQuery,
  selectedTags,
  fallbackTags,
  onChangeFilterQuery,
  onSubmitSearch,
  onToggleTag,
  onClearTags,
  onBackToHome,
  onSwitchToGrid,
  onOpenAddMeme,
  onRate,
  onToggleSave,
  onShare,
  onOpenReport,
  onOpenTagSuggest,
  onOpenUserProfile,
  onAdminEdit,
  onAdminDelete,
  initialIndex = 0,
  onActiveIndexChange,
}) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [containerSize, setContainerSize] = useState({
    width: windowWidth,
    height: windowHeight,
  });
  const reelsEntries = useMemo<ReelsFeedEntry[]>(() => {
    const list: ReelsFeedEntry[] = [];
    for (let i = 0; i < memes.length; i += 1) {
      const m = memes[i];
      list.push({ type: 'meme', key: m.id, meme: m });
      if ((i + 1) % 3 === 0) {
        const adSlot = Math.floor((i + 1) / 3);
        list.push({ type: 'ad', key: `reels-ad-${adSlot}`, adSlot });
      }
    }
    return list;
  }, [memes]);

  const safeInitialIndex = Math.max(
    0,
    Math.min(initialIndex, Math.max(0, reelsEntries.length - 1))
  );
  const mountedInitialIndexRef = useRef(safeInitialIndex);
  const [activeIndex, setActiveIndex] = useState(safeInitialIndex);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [filterDrawerRendered, setFilterDrawerRendered] = useState(false);
  const [safetyTarget, setSafetyTarget] = useState<MemeItem | null>(null);
  const filterDrawerAnim = useRef(new Animated.Value(0)).current;

  const openFilterDrawer = useCallback(() => {
    setFilterDrawerOpen(true);
    setFilterDrawerRendered(true);
    filterDrawerAnim.stopAnimation();
    Animated.timing(filterDrawerAnim, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [filterDrawerAnim]);

  const closeFilterDrawer = useCallback(() => {
    setFilterDrawerOpen(false);
    filterDrawerAnim.stopAnimation();
    Animated.timing(filterDrawerAnim, {
      toValue: 0,
      duration: 260,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setFilterDrawerRendered(false);
      }
    });
  }, [filterDrawerAnim]);

  const toggleFilterDrawer = useCallback(() => {
    if (filterDrawerOpen) {
      closeFilterDrawer();
    } else {
      openFilterDrawer();
    }
  }, [filterDrawerOpen, openFilterDrawer, closeFilterDrawer]);

  const flatListRef = useRef<FlatList<ReelsFeedEntry>>(null);
  const onActiveIndexChangeRef = useRef(onActiveIndexChange);
  onActiveIndexChangeRef.current = onActiveIndexChange;
  const viewabilityConfigRef = useRef({ itemVisiblePercentThreshold: 60 });
  const onViewableItemsChangedRef = useRef(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      const first = viewableItems[0];
      if (first && typeof first.index === 'number') {
        setActiveIndex(first.index);
        onActiveIndexChangeRef.current?.(first.index);
      }
    }
  );

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setContainerSize((prev) =>
        prev.width === width && prev.height === height
          ? prev
          : { width, height }
      );
    }
  }, []);

  const feedWidth = containerSize.width;
  const feedHeight = containerSize.height;
  const isNarrow = feedWidth < 360;

  const handleRandomScroll = useCallback(() => {
    const memeIndices: number[] = [];
    for (let i = 0; i < reelsEntries.length; i += 1) {
      if (reelsEntries[i].type === 'meme') {
        memeIndices.push(i);
      }
    }
    if (memeIndices.length <= 1) return;
    const pool = memeIndices.filter((idx) => idx !== activeIndex);
    const nextIdx = pool[Math.floor(Math.random() * pool.length)] ?? memeIndices[0];
    flatListRef.current?.scrollToIndex({ index: nextIdx, animated: true });
  }, [reelsEntries, activeIndex]);

  const handleHideTarget = useCallback(async () => {
    if (!safetyTarget) return;
    await hideMemeId(
      safetyTarget.id,
      safetyTarget.title,
      safetyTarget.thumbnailUrl || safetyTarget.imageUrl,
      safetyTarget.mediaType === 'video' ? 'video' : 'image'
    );
    setSafetyTarget(null);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert('Gönderi akışınızdan gizlendi.');
    } else {
      Alert.alert('Gizlendi', 'Bu gönderi akışınızdan gizlendi.');
    }
  }, [safetyTarget]);

  const handleBlockTarget = useCallback(async () => {
    const username = safetyTarget?.uploaderNickname?.trim();
    if (!username) return;
    await blockUsername(username);
    setSafetyTarget(null);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(`@${username} engellendi.`);
    } else {
      Alert.alert(
        'Kullanıcı Engellendi',
        `@${username} adlı kullanıcının içerikleri artık görünmeyecek.`
      );
    }
  }, [safetyTarget]);

  const getItemLayout = useCallback(
    (_: ArrayLike<ReelsFeedEntry> | null | undefined, index: number) => ({
      length: feedHeight,
      offset: feedHeight * index,
      index,
    }),
    [feedHeight]
  );

  const renderSlide = useCallback(
    ({ item, index }: { item: ReelsFeedEntry; index: number }) => {
      if (item.type === 'ad') {
        return <ReelsFeedAdSlide slideWidth={feedWidth} slideHeight={feedHeight} />;
      }
      const meme = item.meme;
      return (
        <ExploreReelsSlide
          meme={meme}
          slideWidth={feedWidth}
          slideHeight={feedHeight}
          topInset={topInset}
          isActive={index === activeIndex}
          isOverlayModalOpen={isOverlayModalOpen || Boolean(safetyTarget)}
          avgRating={ratingsMap[meme.id] ?? meme.rating ?? 0}
          userRating={userRatingsMap[meme.id] ?? (meme as any).userRating ?? 0}
          isSaved={savedMemeIds.includes(meme.id)}
          isAdmin={isAdmin}
          isNarrow={isNarrow}
          onRate={onRate}
          onToggleSave={onToggleSave}
          onShare={onShare}
          onToggleTag={onToggleTag}
          onOpenTagSuggest={onOpenTagSuggest}
          onOpenSafetyMenu={setSafetyTarget}
          onOpenUserProfile={onOpenUserProfile}
          onAdminEdit={onAdminEdit}
          onAdminDelete={onAdminDelete}
        />
      );
    },
    [
      feedWidth,
      feedHeight,
      topInset,
      activeIndex,
      isOverlayModalOpen,
      safetyTarget,
      ratingsMap,
      userRatingsMap,
      savedMemeIds,
      isAdmin,
      isNarrow,
      onRate,
      onToggleSave,
      onShare,
      onToggleTag,
      onOpenTagSuggest,
      onOpenUserProfile,
      onAdminEdit,
      onAdminDelete,
    ]
  );

  const activeFilterCount =
    selectedTags.length + (filterQuery.trim().length > 0 ? 1 : 0);

  return (
    <View style={styles.root} onLayout={handleLayout}>
      {/* Floating Top Header */}
      <View style={[styles.topHeaderWrap, { top: topInset + 6 }]}>
        <View style={styles.topHeaderRow}>
          <Pressable onPress={onBackToHome} style={styles.circleBtnYellow}>
            <CartoonCornerGloss size="sm" top={2.5} left={3} />
            <ArrowLeft size={20} color="#000000" strokeWidth={3} />
          </Pressable>

          <Pressable
            onPress={toggleFilterDrawer}
            style={styles.filterPillBtn}
          >
            <Search size={15} color="#000000" strokeWidth={2.6} />
            <Text style={styles.filterPillText} numberOfLines={1}>
              {filterQuery.trim()
                ? filterQuery.trim()
                : selectedTags.length > 0
                  ? `${selectedTags.length} etiket seçili`
                  : 'Ara veya Filtrele'}
            </Text>
            {activeFilterCount > 0 && (
              <View style={styles.filterCountBadge}>
                <Text style={styles.filterCountBadgeText}>
                  {activeFilterCount}
                </Text>
              </View>
            )}
          </Pressable>

          <Pressable
            onPress={onSwitchToGrid}
            style={styles.circleBtnCyan}
            accessibilityLabel="Izgara Görünümüne Geç"
          >
            <CartoonCornerGloss size="xs" top={2} left={3} />
            <LayoutGrid size={17} color="#000000" strokeWidth={2.7} />
          </Pressable>

          <Pressable
            onPress={handleRandomScroll}
            style={styles.circleBtnYellow}
            accessibilityLabel="Rastgele Meme"
          >
            <CartoonCornerGloss size="xs" top={2} left={3} />
            <Shuffle size={17} color="#000000" strokeWidth={2.7} />
          </Pressable>
        </View>

        {filterDrawerRendered && (
          <Animated.View
            style={[
              styles.filterDrawer,
              {
                opacity: filterDrawerAnim,
                transform: [
                  {
                    translateY: filterDrawerAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-16, 0],
                    }),
                  },
                  {
                    scale: filterDrawerAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.97, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <CartoonSearchInput
              compact
              value={filterQuery}
              onChangeText={onChangeFilterQuery}
              placeholder="Meme veya etiket ara..."
              returnKeyType="search"
              onSubmitEditing={() => {
                closeFilterDrawer();
                onSubmitSearch();
              }}
              rightElement={
                <View style={styles.drawerRightActions}>
                  {filterQuery.length > 0 && (
                    <Pressable
                      onPress={() => onChangeFilterQuery('')}
                      style={styles.drawerClearBtn}
                    >
                      <X size={13} color="#000000" strokeWidth={2.5} />
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => {
                      closeFilterDrawer();
                      onSubmitSearch();
                    }}
                    style={styles.drawerSearchBtn}
                  >
                    <Search size={13} color="#000000" strokeWidth={2.8} />
                  </Pressable>
                </View>
              }
            />
            <PopularTagsBar
              limit={18}
              selectedTags={selectedTags}
              onClearSelected={onClearTags}
              onPressTag={onToggleTag}
              extraTags={fallbackTags}
              badgeHeight={34}
              style={{ marginTop: 8 }}
            />
          </Animated.View>
        )}
      </View>

      {/* Main Content */}
      {isLoading && memes.length === 0 ? (
        <View style={styles.centerStateBox}>
          <ActivityIndicator size="large" color={CARTOON_COLORS.yellow} />
          <Text style={styles.centerStateText}>Akış hazırlanıyor...</Text>
        </View>
      ) : loadError && memes.length === 0 ? (
        <View style={styles.centerStateBox}>
          <CartoonCard
            borderRadius={20}
            shadowOffset={4}
            bgColor="#FEE2E2"
            style={styles.stateCard}
            contentStyle={styles.stateCardInner}
          >
            <Text style={styles.stateTitle}>Bağlantı Hatası</Text>
            <Text style={styles.stateDesc}>{loadError}</Text>
            <CartoonButton
              label="Tekrar Dene"
              onPress={onRetry}
              bgColor={CARTOON_COLORS.yellow}
              borderRadius={16}
              shadowSize={3}
              style={{ alignSelf: 'center', marginTop: 10 }}
              faceStyle={{ height: 40, paddingVertical: 0, paddingHorizontal: 18 }}
            />
          </CartoonCard>
        </View>
      ) : memes.length === 0 ? (
        <View style={styles.centerStateBox}>
          <CartoonCard
            borderRadius={20}
            shadowOffset={4}
            bgColor={CARTOON_COLORS.pastelYellow}
            style={styles.stateCard}
            contentStyle={styles.stateCardInner}
          >
            <Text style={styles.stateTitle}>Bu filtrede henüz meme yok!</Text>
            <Text style={styles.stateDesc}>
              İlk ekleyen sen olmak ister misin?
            </Text>
            <CartoonButton
              label="Yeni Meme Ekle"
              onPress={onOpenAddMeme}
              bgColor={CARTOON_COLORS.green}
              icon={<Plus size={16} color="#000000" strokeWidth={3} />}
              borderRadius={16}
              shadowSize={3}
              style={{ alignSelf: 'center', marginTop: 10 }}
              faceStyle={{ height: 40, paddingVertical: 0, paddingHorizontal: 18 }}
            />
          </CartoonCard>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={reelsEntries}
          keyExtractor={(item) => item.key}
          renderItem={renderSlide}
          disableIntervalMomentum
          snapToInterval={feedHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          scrollsToTop={false}
          getItemLayout={getItemLayout}
          initialScrollIndex={
            mountedInitialIndexRef.current > 0
              ? mountedInitialIndexRef.current
              : undefined
          }
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              flatListRef.current?.scrollToIndex({
                index: Math.min(info.index, Math.max(0, reelsEntries.length - 1)),
                animated: false,
              });
            }, 50);
          }}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={3}
          removeClippedSubviews={Platform.OS === 'android'}
          viewabilityConfig={viewabilityConfigRef.current}
          onViewableItemsChanged={onViewableItemsChangedRef.current}
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.6}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={CARTOON_COLORS.yellow}
              colors={[CARTOON_COLORS.yellow]}
            />
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={CARTOON_COLORS.yellow} />
              </View>
            ) : undefined
          }
        />
      )}

      <MemeSafetyMenu
        visible={Boolean(safetyTarget)}
        title={safetyTarget?.title}
        uploaderUsername={safetyTarget?.uploaderNickname}
        onClose={() => setSafetyTarget(null)}
        onReport={() => {
          const target = safetyTarget;
          setSafetyTarget(null);
          if (target) onOpenReport(target);
        }}
        onHide={handleHideTarget}
        onBlockUser={safetyTarget?.uploaderNickname ? handleBlockTarget : undefined}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  slideContainer: {
    backgroundColor: '#0B0F19',
    position: 'relative',
  },
  mediaStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topHeaderWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 30,
    alignItems: 'center',
  },
  topHeaderRow: {
    width: '100%',
    maxWidth: 430,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleBtnYellow: {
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
  circleBtnCyan: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    flexShrink: 0,
  },
  filterPillBtn: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 2.5,
    borderColor: '#000000',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    gap: 6,
    minWidth: 0,
  },
  filterPillText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#0F172A',
    flex: 1,
  },
  filterCountBadge: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  filterCountBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10.5,
    color: '#000000',
  },
  filterDrawer: {
    width: '100%',
    maxWidth: 430,
    marginTop: 8,
    backgroundColor: '#FFFDF7',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#000000',
    padding: 10,
  },
  drawerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  drawerClearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: CARTOON_COLORS.pastelPink,
    borderWidth: 1.8,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerSearchBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 1.8,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightRail: {
    position: 'absolute',
    right: 12,
    bottom: 106,
    alignItems: 'center',
    gap: 14,
    zIndex: 20,
  },
  railIconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.65,
    shadowRadius: 3,
    elevation: 3,
  },
  railRatingBtn: {
    height: undefined,
    minHeight: 44,
    gap: 2,
  },
  railRatingText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    lineHeight: 14,
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 3,
  },
  starBarFloat: {
    position: 'absolute',
    right: 54,
    top: 2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 5,
    zIndex: 25,
  },
  bottomInfoOverlay: {
    position: 'absolute',
    left: 14,
    right: 76,
    bottom: 104,
    zIndex: 15,
  },
  uploaderPill: {
    alignSelf: 'flex-start',
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 2,
    marginBottom: 6,
  },
  uploaderText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  memeTitleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 15.5,
    lineHeight: 20,
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 4,
    marginBottom: 6,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 3,
    paddingRight: 3,
  },
  tagChipWrap: {
    position: 'relative',
  },
  tagChipShadow: {
    position: 'absolute',
    top: 2,
    left: 2,
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: '#000000',
    zIndex: 1,
  },
  tagChip: {
    position: 'relative',
    zIndex: 2,
    backgroundColor: CARTOON_COLORS.pastelYellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  tagChipText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
  },
  centerStateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 10,
  },
  centerStateText: {
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#E2E8F0',
  },
  stateCard: {
    width: '100%',
    maxWidth: 340,
  },
  stateCardInner: {
    padding: 20,
    alignItems: 'center',
  },
  stateTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16.5,
    color: '#000000',
    textAlign: 'center',
  },
  stateDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#334155',
    textAlign: 'center',
    marginTop: 4,
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
