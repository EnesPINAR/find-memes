import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  useWindowDimensions,
  Share,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Sharing from 'expo-sharing';
import { ArrowLeft, Search, X, Plus } from 'lucide-react-native';
import { ColorfulTitle } from '../components/ColorfulTitle';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import { ExpoUIButton } from '../components/ExpoUIButton';
import {
  CartoonCard,
  CartoonButton,
  CartoonSearchInput,
  CartoonCornerGloss,
  RoughCornerAccent,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import { SearchBestMatchCard } from '../components/search/SearchBestMatchCard';
import { SearchResultsSkeleton } from '../components/cartoon/CartoonSkeleton';
import { SearchAlternativesGrid } from '../components/search/SearchAlternativesGrid';
import { SearchFullscreenModal } from '../components/search/SearchFullscreenModal';
import { ExploreReportModal } from '../components/explore/ExploreReportModal';
import { ExploreTagSuggestModal } from '../components/explore/ExploreTagSuggestModal';
import { AdminQuickModerateModals } from '../components/admin/AdminQuickModerateModals';
import { MemeItem } from '../types/meme';
import { searchMemes } from '../data/mockMemes';
import { memesApi, reportsApi, resolveMediaUrl } from '../services/api';
import { trackMemeDetailOpenAndMaybeShowAd } from '../services/adManager';
import { getModerationState, subscribeModeration, hideMemeId } from '../services/moderationStore';

function normalizeSearchMeme(m: any): MemeItem {
  return {
    ...m,
    imageUrl: resolveMediaUrl(m?.imageUrl || m?.mediaUrl),
    thumbnailUrl: m?.thumbnailUrl ? resolveMediaUrl(m.thumbnailUrl) : null,
    mediaType: (m?.mediaType || 'image').toLowerCase() === 'video' ? 'video' : 'image',
  };
}

interface SearchResultsScreenProps {
  initialQuery: string;
  onBackToHome: () => void;
  onOpenAddMeme: (tag?: string) => void;
  onTabPress: (tab: TabType) => void;
  onOpenMemeDetective?: () => void;
  savedMemeIds?: string[];
  onToggleSaveMeme?: (memeId: string) => void;
  isAdmin?: boolean;
  onOpenUserProfile?: (username: string) => void;
}

export const SearchResultsScreen: React.FC<SearchResultsScreenProps> = ({
  initialQuery,
  onBackToHome,
  onOpenAddMeme,
  onTabPress,
  onOpenMemeDetective,
  savedMemeIds = [],
  onToggleSaveMeme,
  isAdmin = false,
  onOpenUserProfile,
}) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const topInset = Platform.OS === 'web' && windowWidth > 500 ? 48 : Math.max(insets.top, 20);

  const [query, setQuery] = useState(initialQuery || 'Örnek arama');
  const [searchData, setSearchData] = useState(() =>
    searchMemes(initialQuery || 'Örnek arama')
  );
  const [currentBest, setCurrentBest] = useState<MemeItem>(searchData.bestMatch);
  const [alternatives, setAlternatives] = useState<MemeItem[]>(
    searchData.alternatives
  );
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const [bestMatchSlideIndex, setBestMatchSlideIndex] = useState(0);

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
  const [isSearching, setIsSearching] = useState<boolean>(Boolean(initialQuery?.trim()));
  const [moderationState, setModerationState] = useState(getModerationState());

  useEffect(() => {
    setModerationState(getModerationState());
    return subscribeModeration(() => {
      setModerationState(getModerationState());
    });
  }, []);

  const isHiddenOrBlocked = useCallback(
    (m: MemeItem) => {
      if (moderationState.hiddenMemeIds.includes(m.id)) return true;
      const author = (m.uploaderNickname || '').trim().toLowerCase();
      return Boolean(author && moderationState.blockedUsernames.includes(author));
    },
    [moderationState],
  );

  const visibleAlternatives = alternatives.filter((m) => !isHiddenOrBlocked(m));
  const effectiveBest =
    isHiddenOrBlocked(currentBest) && visibleAlternatives.length > 0
      ? visibleAlternatives[0]
      : currentBest;

  const lastExecutedQueryRef = useRef<string>('');
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const bestMatchYRef = useRef<number>(0);

  const executeSearch = useCallback(async (q: string) => {
    const cleanQ = q.trim();
    if (!cleanQ) {
      setIsSearching(false);
      return;
    }
    if (lastExecutedQueryRef.current.toLowerCase() === cleanQ.toLowerCase()) {
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    try {
      const data = await memesApi.search(cleanQ);
      if (data && data.bestMatch) {
        lastExecutedQueryRef.current = cleanQ;
        const normalizedBest = normalizeSearchMeme(data.bestMatch);
        const normalizedAlts = Array.isArray(data.alternatives)
          ? data.alternatives.map(normalizeSearchMeme)
          : [];
        setSearchData({
          ...data,
          bestMatch: normalizedBest,
          alternatives: normalizedAlts,
        });
        setCurrentBest(normalizedBest);
        setAlternatives(normalizedAlts);
        return;
      }
    } catch {
      // fallback
    } finally {
      setIsSearching(false);
    }
    lastExecutedQueryRef.current = cleanQ;
    const fallback = searchMemes(cleanQ);
    setSearchData(fallback);
    setCurrentBest(fallback.bestMatch);
    setAlternatives(fallback.alternatives);
  }, []);

  useEffect(() => {
    if (
      initialQuery &&
      lastExecutedQueryRef.current.toLowerCase() !== initialQuery.trim().toLowerCase()
    ) {
      setQuery(initialQuery);
      executeSearch(initialQuery);
    }
  }, [initialQuery, executeSearch]);

  const handleSearchSubmit = () => {
    if (query.trim()) {
      executeSearch(query);
    }
  };

  const handleSelectAlternative = (item: MemeItem, index: number) => {
    const oldBest = currentBest;
    setCurrentBest(item);
    setBestMatchSlideIndex(0);
    setAlternatives((prev) => {
      const updated = [...prev];
      updated[index] = oldBest;
      return updated;
    });
    scrollViewRef.current?.scrollTo({
      y: Math.max(0, bestMatchYRef.current - 8),
      animated: true,
    });
  };

  const handleOpenReportModal = () => {
    setSelectedReason('');
    setReportDescription('');
    setReportError(null);
    setReportModalVisible(true);
  };

  const handleSubmitReport = async () => {
    if (!selectedReason) {
      setReportError('Lütfen bir rapor sebebi seçin.');
      return;
    }
    if (!reportDescription.trim()) {
      setReportError('Lütfen kısaca bir açıklama girin.');
      return;
    }

    try {
      await reportsApi.create(currentBest.id, selectedReason, reportDescription.trim());
      await hideMemeId(
        currentBest.id,
        currentBest.title,
        currentBest.thumbnailUrl || currentBest.imageUrl,
        currentBest.mediaType === 'video' ? 'video' : 'image'
      );
      setReportModalVisible(false);
      const msg = `"${currentBest.title}" başlıklı meme "${selectedReason}" sebebiyle bildirildi, akışınızdan kaldırıldı ve 24 saat içinde incelenecektir. 🛡️`;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        setTimeout(() => window.alert(msg), 150);
      } else {
        Alert.alert('Rapor Gönderildi', msg);
      }
    } catch (err: any) {
      setReportError(err?.message || 'Rapor gönderilemedi. Lütfen tekrar deneyin.');
    }
  };

  const handleOpenTagSuggestModal = () => {
    setSuggestTagInput('');
    setSuggestedTagsList([]);
    setSuggestTagError(null);
    setTagSuggestModalVisible(true);
  };

  const handleAddSuggestedTag = () => {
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
        const alreadyInMeme = (currentBest.tags || []).some(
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
    if (!currentBest?.id) return;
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
          !(currentBest.tags || []).some(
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
        await memesApi.suggestTag(currentBest.id, tag);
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

  const handleShareMeme = async () => {
    try {
      const tagText =
        currentBest.tags && currentBest.tags.length > 0
          ? currentBest.tags.map((t) => `#${t}`).join(' ')
          : '';
      const shareCaption = `${currentBest.title} 😂 ${tagText}`.trim();

      const isLocalFile =
        Platform.OS !== 'web' &&
        (currentBest.imageUrl.startsWith('file://') ||
          currentBest.imageUrl.startsWith('content://'));

      if (isLocalFile) {
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(currentBest.imageUrl, {
            dialogTitle: `${currentBest.title} - Paylaş`,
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
          title: currentBest.title,
          text: shareCaption,
          url: currentBest.imageUrl,
        });
        return;
      }

      await Share.share(
        {
          title: currentBest.title,
          message:
            Platform.OS === 'ios'
              ? shareCaption
              : `${shareCaption}\n${currentBest.imageUrl}`,
          url: currentBest.imageUrl,
        },
        {
          dialogTitle: `${currentBest.title} - Paylaş`,
          subject: currentBest.title,
        }
      );
    } catch {
      Alert.alert('Paylaşım', 'Paylaşım ekranı açılamadı.');
    }
  };

  const handleSelectTag = (tag: string) => {
    setQuery(tag);
    executeSearch(tag);
  };

  return (
    <View style={[styles.safeArea, { paddingTop: topInset }]}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Header Row with Standard Back Button + Colorful Title */}
        <View style={styles.topHeaderRow}>
          <Pressable onPress={onBackToHome} style={styles.backBtn}>
            <CartoonCornerGloss size="sm" top={2.5} left={3} />
            <ArrowLeft size={22} color="#000000" strokeWidth={3} />
          </Pressable>
          <Pressable onPress={onBackToHome} style={styles.titleContainer}>
            <ColorfulTitle fontSize={36} />
          </Pressable>
          <View style={{ width: 40 }} />
        </View>

        {/* Cartoon 3D Search Bar */}
        <View style={styles.searchBarRow}>
          <CartoonSearchInput
            value={query}
            onChangeText={setQuery}
            placeholder="Meme veya etiket ara..."
            returnKeyType="search"
            onSubmitEditing={handleSearchSubmit}
            rightElement={
              <View style={styles.searchRight}>
                {query.length > 0 && (
                  <Pressable
                    onPress={() => setQuery('')}
                    style={styles.clearBtn}
                  >
                    <X size={16} color="#000000" strokeWidth={2.5} />
                  </Pressable>
                )}
                <Pressable
                  onPress={handleSearchSubmit}
                  style={styles.searchIconBtn}
                >
                  <CartoonCornerGloss size="sm" top={2} left={3} />
                  <Search size={20} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>
            }
          />
        </View>

        {/* If no exact meme matched the search query */}
        {searchData.noExactMatch && (
          <CartoonCard
            borderRadius={20}
            shadowOffset={4}
            bgColor={CARTOON_COLORS.pastelYellow}
            style={styles.noMatchBannerWrapper}
            contentStyle={styles.noMatchBannerCard}
          >
            <Text style={styles.noMatchBannerTitle}>
              &quot;{searchData.query}&quot; için henüz meme bulunamadı!
            </Text>
            <Text style={styles.noMatchBannerDesc}>
              İlk ekleyen sen olabilir veya sahneyi tarif edip topluluktan bulmasını isteyebilirsin!
            </Text>
            <View style={styles.noMatchButtonsCol}>
              <CartoonButton
                label="Yeni Meme Ekle"
                onPress={() => onOpenAddMeme(searchData.query)}
                bgColor={CARTOON_COLORS.green}
                icon={<Plus size={16} color="#000000" strokeWidth={3} />}
                borderRadius={16}
                shadowSize={3}
                style={styles.noMatchAddBtn}
                faceStyle={styles.noMatchAddBtnFace}
              />
              {onOpenMemeDetective && (
                <CartoonButton
                  label="Sahneyi Anlat, Topluluk Bulsun 🕵️‍♂️"
                  onPress={onOpenMemeDetective}
                  bgColor={CARTOON_COLORS.yellow}
                  borderRadius={16}
                  shadowSize={3}
                  style={styles.noMatchAddBtn}
                  faceStyle={styles.noMatchAddBtnFace}
                />
              )}
            </View>
          </CartoonCard>
        )}

        {isSearching ? (
          <SearchResultsSkeleton />
        ) : (
          <>
            <View
              style={{ width: '100%', alignItems: 'center' }}
              onLayout={(e) => {
                bestMatchYRef.current = e.nativeEvent.layout.y;
              }}
            >
              {/* Best Match Card + Rating + Actions + Tags */}
            {!isHiddenOrBlocked(effectiveBest) ? (
              <SearchBestMatchCard
                meme={effectiveBest}
                uploaderHandle={`@${effectiveBest.uploaderNickname || 'anonim'}`}
                isSaved={savedMemeIds.includes(effectiveBest.id)}
                isPaused={fullscreenVisible}
                onOpenFullscreen={() => {
                  trackMemeDetailOpenAndMaybeShowAd(() => setFullscreenVisible(true));
                }}
                onOpenReport={handleOpenReportModal}
                onRate={(score) => {
                  memesApi
                    .rateMeme(effectiveBest.id, score)
                    .catch((err) => console.warn('Search rate error:', err));
                }}
                onToggleSave={() => onToggleSaveMeme && onToggleSaveMeme(effectiveBest.id)}
                onShare={handleShareMeme}
                onSelectTag={handleSelectTag}
                onOpenTagSuggest={handleOpenTagSuggestModal}
                onPressUploader={onOpenUserProfile}
                initialSlideIndex={bestMatchSlideIndex}
                onSlideChange={setBestMatchSlideIndex}
                isAdmin={isAdmin}
                onAdminEdit={() => setAdminEditTarget(effectiveBest)}
                onAdminDelete={() => setAdminDeleteTarget(effectiveBest)}
              />
            ) : (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ ...CARTOON_FONTS.bold, color: '#64748B', textAlign: 'center' }}>
                  Bu arama sonucu gizlediğiniz veya engellediğiniz içerikler nedeniyle filtrelendi.
                </Text>
              </View>
            )}
            </View>

            {/* "Bu değil mi?" Heading + Cartoon "Sen ekle (+)" Button */}
            <View style={styles.actionRow}>
              <View>
                <Text style={styles.questionText}>Bu değil mi?</Text>
                <RoughCornerAccent width={95} height={10} color="#000000" />
              </View>

              <ExpoUIButton
                label="Sen ekle"
                onPress={() => onOpenAddMeme(query)}
                bgColor={CARTOON_COLORS.yellow}
              />
            </View>

            {/* 2-Column Pinterest Masonry Grid of Alternative Memes */}
            <SearchAlternativesGrid
              alternatives={visibleAlternatives}
              windowWidth={windowWidth}
              onSelectAlternative={handleSelectAlternative}
            />
          </>
        )}
      </ScrollView>

      {/* Full-Screen Meme Lightbox Popup Modal */}
      <SearchFullscreenModal
        visible={fullscreenVisible}
        meme={effectiveBest}
        uploaderHandle={`@${effectiveBest.uploaderNickname || 'anonim'}`}
        isSaved={savedMemeIds.includes(effectiveBest.id)}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        windowHeight={windowHeight}
        onClose={() => setFullscreenVisible(false)}
        onSelectTag={(tag) => {
          setFullscreenVisible(false);
          handleSelectTag(tag);
        }}
        onOpenTagSuggest={handleOpenTagSuggestModal}
        onToggleSave={() => onToggleSaveMeme && onToggleSaveMeme(currentBest.id)}
        onOpenReport={handleOpenReportModal}
        onShare={handleShareMeme}
        onPressUploader={onOpenUserProfile}
        initialSlideIndex={bestMatchSlideIndex}
        onSlideChange={setBestMatchSlideIndex}
        isAdmin={isAdmin}
      />

      {/* Report Meme Popup Modal */}
      <ExploreReportModal
        visible={reportModalVisible}
        memeTitle={currentBest.title}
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

      {/* Suggest Tags Popup Modal */}
      <ExploreTagSuggestModal
        visible={tagSuggestModalVisible}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        suggestedTags={suggestedTagsList}
        tagInput={suggestTagInput}
        error={suggestTagError}
        onChangeTagInput={(val) => {
          setSuggestTagInput(val.replace(/^#+/, ''));
          setSuggestTagError(null);
        }}
        onAddTag={handleAddSuggestedTag}
        onRemoveTag={handleRemoveSuggestedTag}
        onClose={() => setTagSuggestModalVisible(false)}
        onSubmit={handleSubmitTagSuggestions}
      />

      {/* Cartoon 3D Bottom Navigation Bar */}
      <BottomNavBar activeTab="search" onTabPress={onTabPress} isAdmin={isAdmin} />

      <AdminQuickModerateModals
        editTarget={adminEditTarget}
        deleteTarget={adminDeleteTarget}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        onCloseEdit={() => setAdminEditTarget(null)}
        onCloseDelete={() => setAdminDeleteTarget(null)}
        onMemeUpdated={(memeId, updated) => {
          if (currentBest.id === memeId) {
            setCurrentBest((prev) => ({
              ...prev,
              title: updated.title,
              tags: updated.tags,
            }));
          }
          setAlternatives((prev) =>
            prev.map((m) =>
              m.id === memeId ? { ...m, title: updated.title, tags: updated.tags } : m
            )
          );
        }}
        onMemeDeleted={(memeId) => {
          const remaining = alternatives.filter((m) => m.id !== memeId);
          setAlternatives(remaining);
          if (currentBest.id === memeId && remaining.length > 0) {
            setCurrentBest(remaining[0]);
            setAlternatives(remaining.slice(1));
          }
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
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 120,
    alignItems: 'center',
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 360,
    marginBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  titleContainer: {
    alignItems: 'center',
  },
  searchBarRow: {
    width: '100%',
    maxWidth: 360,
    marginBottom: 14,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  questionText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 22,
    color: '#000000',
  },
  noMatchBannerWrapper: {
    width: '100%',
    maxWidth: 360,
    marginBottom: 14,
  },
  noMatchBannerCard: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 20,
    alignItems: 'center',
  },
  noMatchBannerTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
    textAlign: 'center',
  },
  noMatchBannerDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#334155',
    textAlign: 'center',
    marginTop: 3,
    marginBottom: 10,
  },
  noMatchButtonsCol: {
    width: '100%',
    gap: 8,
    marginTop: 4,
  },
  noMatchAddBtn: {
    alignSelf: 'stretch',
    marginBottom: 4,
  },
  noMatchAddBtnFace: {
    height: 40,
    paddingVertical: 0,
    paddingHorizontal: 16,
    borderWidth: 2.5,
  },
});
