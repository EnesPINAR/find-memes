import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
  Platform,
  useWindowDimensions,
  Share,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as Sharing from 'expo-sharing';
import { ArrowLeft, Search, X, Plus, Shuffle } from 'lucide-react-native';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import {
  CartoonCard,
  CartoonButton,
  CartoonSearchInput,
  CartoonBadge,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import { ExploreMasonryPin } from '../components/explore/ExploreMasonryPin';
import { ExploreDetailModal } from '../components/explore/ExploreDetailModal';
import { ExploreFullscreenModal } from '../components/explore/ExploreFullscreenModal';
import { ExploreReportModal } from '../components/explore/ExploreReportModal';
import { ExploreTagSuggestModal } from '../components/explore/ExploreTagSuggestModal';
import { MemeItem } from '../types/meme';
import { memesApi, reportsApi, resolveMediaUrl } from '../services/api';
import { ExploreFeedAdCard } from '../components/ads/ExploreFeedAdCard';
import { trackMemeDetailOpenAndMaybeShowAd } from '../services/adManager';

interface ExploreScreenProps {
  onBackToHome: () => void;
  onSearchTagOrQuery: (query: string) => void;
  onOpenAddMeme: (tag?: string) => void;
  onTabPress: (tab: TabType) => void;
  onOpenMemeDetective?: () => void;
  savedMemeIds?: string[];
  onToggleSaveMeme?: (memeId: string) => void;
  isAdmin?: boolean;
}

// Fallback deterministic varied ratios if an item has no aspectRatio yet
const FALLBACK_RATIOS = [0.68, 1.22, 0.95, 0.64, 0.78, 1.15, 0.66, 1.28];

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  onBackToHome,
  onSearchTagOrQuery,
  onOpenAddMeme,
  onTabPress,
  savedMemeIds = [],
  onToggleSaveMeme,
  isAdmin = false,
}) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const topInset =
    Platform.OS === 'web' && windowWidth > 500 ? 48 : Math.max(insets.top, 20);

  const [filterQuery, setFilterQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Live memes loaded from backend API (Prisma / PostgreSQL)
  const [memes, setMemes] = useState<MemeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  // Load live memes from backend database
  const loadLiveMemes = useCallback(async () => {
    try {
      const res = await memesApi.getExplore(undefined, 1, 50, 'latest');
      const rawItems: MemeItem[] = Array.isArray(res) ? res : (res as any)?.data || [];
      const items: MemeItem[] = rawItems.map((m) => ({
        ...m,
        imageUrl: resolveMediaUrl(m.imageUrl || (m as any).mediaUrl),
        thumbnailUrl: m.thumbnailUrl ? resolveMediaUrl(m.thumbnailUrl) : null,
      }));
      setMemes(items);
      setLoadError(null);
      const avgMap: Record<string, number> = {};
      const userMap: Record<string, number> = {};
      for (const m of items) {
        avgMap[m.id] = typeof m.rating === 'number' ? m.rating : 0;
        userMap[m.id] = typeof (m as any).userRating === 'number' ? (m as any).userRating : 0;
      }
      setRatingsMap(avgMap);
      setUserRatingsMap(userMap);
    } catch (err: any) {
      console.warn('Explore live memes error:', err);
      setLoadError(err?.message || 'Sunucuya bağlanılamadı.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLiveMemes();
    }, [loadLiveMemes])
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadLiveMemes();
  }, [loadLiveMemes]);

  // Measure real aspect ratio for any meme without an explicit aspectRatio
  useEffect(() => {
    memes.forEach((meme) => {
      if (
        !meme.aspectRatio &&
        !measuredRatios[meme.id] &&
        meme.imageUrl &&
        meme.mediaType !== 'video'
      ) {
        Image.getSize(
          meme.imageUrl,
          (w, h) => {
            if (w > 0 && h > 0) {
              setMeasuredRatios((prev) => ({
                ...prev,
                [meme.id]: w / h,
              }));
            }
          },
          () => {
            // Ignore measurement error, fallback ratio is used
          }
        );
      }
    });
  }, [memes, measuredRatios]);

  // Unique all tags across memes for quick discovery
  const allDiscoveryTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const meme of memes) {
      for (const t of meme.tags || []) {
        tagSet.add(t);
      }
    }
    return Array.from(tagSet);
  }, [memes]);

  // Keep selected tags at the very beginning of the discovery tag bar
  const orderedDiscoveryTags = useMemo(() => {
    if (selectedTags.length === 0) return allDiscoveryTags;
    const remaining = allDiscoveryTags.filter(
      (t) => !selectedTags.some((sel) => sel.toLowerCase() === t.toLowerCase())
    );
    return [...selectedTags, ...remaining];
  }, [allDiscoveryTags, selectedTags]);

  // Filtered memes according to multi-selected tags and search input
  const filteredMemes = useMemo(() => {
    const searchTerms = filterQuery
      .trim()
      .toLowerCase()
      .split(/[\s,#]+/)
      .filter(Boolean);

    const baseFiltered = memes.filter((meme) => {
      if (searchTerms.length > 0) {
        const matchesAllTerms = searchTerms.every(
          (term) =>
            meme.title.toLowerCase().includes(term) ||
            meme.tags.some((t) => t.toLowerCase().includes(term)) ||
            meme.uploaderNickname.toLowerCase().includes(term)
        );
        if (!matchesAllTerms) return false;
      }

      return true;
    });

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
  }, [selectedTags, filterQuery, memes]);

  // Calculate Pinterest-style 2-column staggered Masonry chunks (10 memes per chunk + 1 in-feed ad)
  const FEED_AD_INTERVAL = 10;
  const masonryChunks = useMemo(() => {
    const colWidth = 170;
    const chunks: {
      leftColumn: { meme: MemeItem; cardHeight: number }[];
      rightColumn: { meme: MemeItem; cardHeight: number }[];
      showAdAfter: boolean;
    }[] = [];

    for (let start = 0; start < filteredMemes.length; start += FEED_AD_INTERVAL) {
      const slice = filteredMemes.slice(start, start + FEED_AD_INTERVAL);
      const left: { meme: MemeItem; cardHeight: number }[] = [];
      const right: { meme: MemeItem; cardHeight: number }[] = [];
      let leftTotalHeight = 0;
      let rightTotalHeight = 0;

      slice.forEach((meme, offsetIdx) => {
        const idx = start + offsetIdx;
        const ratio =
          meme.aspectRatio ||
          measuredRatios[meme.id] ||
          FALLBACK_RATIOS[idx % FALLBACK_RATIOS.length];

        const rawHeight = Math.round(colWidth / ratio);
        const cardHeight = Math.max(125, Math.min(265, rawHeight));
        const totalPinHeight = cardHeight + 28;

        if (leftTotalHeight <= rightTotalHeight) {
          left.push({ meme, cardHeight });
          leftTotalHeight += totalPinHeight;
        } else {
          right.push({ meme, cardHeight });
          rightTotalHeight += totalPinHeight;
        }
      });

      chunks.push({
        leftColumn: left,
        rightColumn: right,
        showAdAfter: slice.length === FEED_AD_INTERVAL,
      });
    }

    return chunks;
  }, [filteredMemes, measuredRatios]);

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

  const handleOpenMemeDetail = (meme: MemeItem) => {
    setActiveMeme(meme);
    setDetailModalVisible(true);
    trackMemeDetailOpenAndMaybeShowAd();
  };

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
    setSelectedTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === tag.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.toLowerCase() !== tag.toLowerCase());
      }
      return [...prev, tag];
    });
  };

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
      setReportModalVisible(false);
      const msg = `"${activeMeme.title}" başlıklı meme "${selectedReason}" sebebiyle incelenmek üzere bildirildi. Teşekkürler! 🚩`;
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

  const handleSubmitTagSuggestions = () => {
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

    setTagSuggestModalVisible(false);
    finalTags.forEach(async (tag) => {
      try {
        await memesApi.suggestTag(activeMeme.id, tag);
      } catch (err) {
        console.warn('API tag suggestion error:', err);
      }
    });
    const formattedTags = finalTags.map((t) => `#${t}`).join(', ');
    const msg = `Önerdiğiniz etiketler (${formattedTags}) incelenmek üzere gönderildi. Sistem tarafından onaylandığında meme'e dahil edilecektir! ✨`;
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

  return (
    <View style={[styles.safeArea, { paddingTop: topInset }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={CARTOON_COLORS.orange}
            colors={[CARTOON_COLORS.orange]}
          />
        }
      >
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

        {/* Multi-Select #Tag Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.memeTagsScroll}
          contentContainerStyle={styles.memeTagsContainer}
        >
          {selectedTags.length > 0 && (
            <Pressable
              onPress={() => setSelectedTags([])}
              style={styles.activeTagClearChip}
            >
              <Text style={styles.activeTagClearText}>
                Temizle ({selectedTags.length}) ✕
              </Text>
            </Pressable>
          )}
          {orderedDiscoveryTags.map((tag, idx) => {
            const isTagSelected = selectedTags.some(
              (t) => t.toLowerCase() === tag.toLowerCase()
            );
            return (
              <CartoonBadge
                key={`discover-tag-${tag}`}
                tag={tag}
                index={idx}
                height={38}
                selected={isTagSelected}
                onPress={() => handleToggleTagFilter(tag)}
              />
            );
          })}
        </ScrollView>

        {/* Pinterest Staggered 2-Column Masonry Feed */}
        {isLoading && memes.length === 0 ? (
          <View style={{ paddingVertical: 48, alignItems: 'center', gap: 12 }}>
            <ActivityIndicator size="large" color={CARTOON_COLORS.orange} />
            <Text style={styles.emptyStateDesc}>Memeler veritabanından yükleniyor...</Text>
          </View>
        ) : loadError && memes.length === 0 ? (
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
        ) : filteredMemes.length === 0 ? (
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
          </CartoonCard>
        ) : (
          <>
            {masonryChunks.map((chunk, chunkIdx) => (
              <React.Fragment key={`explore-chunk-${chunkIdx}`}>
                <View style={styles.masonryContainer}>
                  {/* Left Masonry Column */}
                  <View style={styles.masonryColumn}>
                    {chunk.leftColumn.map((item) => (
                      <ExploreMasonryPin
                        key={item.meme.id}
                        meme={item.meme}
                        cardHeight={item.cardHeight}
                        avgRating={ratingsMap[item.meme.id] ?? item.meme.rating ?? 0}
                        onPress={handleOpenMemeDetail}
                      />
                    ))}
                  </View>

                  {/* Right Masonry Column */}
                  <View style={styles.masonryColumn}>
                    {chunk.rightColumn.map((item) => (
                      <ExploreMasonryPin
                        key={item.meme.id}
                        meme={item.meme}
                        cardHeight={item.cardHeight}
                        avgRating={ratingsMap[item.meme.id] ?? item.meme.rating ?? 0}
                        onPress={handleOpenMemeDetail}
                      />
                    ))}
                  </View>
                </View>

                {chunk.showAdAfter && <ExploreFeedAdCard />}
              </React.Fragment>
            ))}
          </>
        )}
      </ScrollView>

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
    alignItems: 'center',
  },
  headerTopRow: {
    width: '100%',
    maxWidth: 420,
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
  activeTagClearChip: {
    height: 38,
    backgroundColor: CARTOON_COLORS.pastelPink,
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 19,
    paddingHorizontal: 14,
    justifyContent: 'center',
    marginBottom: 4,
    marginRight: 4,
  },
  activeTagClearText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#000000',
  },
  masonryContainer: {
    width: '100%',
    maxWidth: 366,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  masonryColumn: {
    width: '48.2%',
    flexDirection: 'column',
  },
  emptyStateWrapper: {
    width: '100%',
    maxWidth: 366,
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
});
