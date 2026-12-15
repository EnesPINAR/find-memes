import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Modal,
  Alert,
  Share,
  Platform,
  useWindowDimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Ban, Image as ImageIcon, MoreVertical, UserCheck, X } from 'lucide-react-native';
import {
  blockUsername,
  getModerationState,
  hideMemeId,
  subscribeModeration,
  unblockUsername,
} from '../services/moderationStore';
import {
  CartoonButton,
  CartoonCard,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import { MemeMasonryCard } from '../components/cartoon/MemeMasonryCard';
import { MasonrySkeletonGrid, ProfileHeroSkeleton } from '../components/cartoon/CartoonSkeleton';
import {
  CartoonSegmentedTabs,
  CartoonSegmentedTabItem,
} from '../components/cartoon/CartoonSegmentedTabs';
import {
  ProfileCustomBackground,
  ProfileBgPattern,
  PROFILE_BG_THEMES,
} from '../components/profile/ProfileCustomBackground';
import { ProfileBadgesShowcase } from '../components/profile/ProfileBadgesShowcase';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import { ExploreDetailModal } from '../components/explore/ExploreDetailModal';
import { ExploreFullscreenModal } from '../components/explore/ExploreFullscreenModal';
import { ExploreReportModal } from '../components/explore/ExploreReportModal';
import { ExploreTagSuggestModal } from '../components/explore/ExploreTagSuggestModal';
import { AdminQuickModerateModals } from '../components/admin/AdminQuickModerateModals';
import { MemeItem } from '../types/meme';
import {
  usersApi,
  memesApi,
  reportsApi,
  resolveMediaUrl,
  PublicUserProfileResponse,
} from '../services/api';
import { trackMemeDetailOpenAndMaybeShowAd } from '../services/adManager';

interface PublicProfileScreenProps {
  username: string;
  onBack: () => void;
  onTabPress: (tab: TabType) => void;
  onSearchTagOrQuery: (query: string) => void;
  savedMemeIds?: string[];
  onToggleSaveMeme?: (memeId: string) => void;
  isAdmin?: boolean;
  onOpenUserProfile?: (username: string) => void;
}

type PublicProfileTab = 'uploaded' | 'starred' | 'saved';

const FALLBACK_RATIOS = [0.75, 1.15, 0.9, 0.68, 1.05, 0.8];
const PROFILE_PAGE_SIZE = 24;

function mapPublicMeme(m: any, fallbackUsername: string): MemeItem {
  const tags: string[] = Array.isArray(m.tags)
    ? m.tags
        .map((t: any) => (typeof t === 'string' ? t : t?.tag?.name || t?.name || ''))
        .filter(Boolean)
    : [];

  return {
    id: m.id,
    title: m.title || 'Meme',
    imageUrl: resolveMediaUrl(m.mediaUrl || m.imageUrl),
    thumbnailUrl: m.thumbnailUrl ? resolveMediaUrl(m.thumbnailUrl) : null,
    mediaType: (m.mediaType || 'image').toLowerCase() === 'video' ? 'video' : 'image',
    mediaItems: Array.isArray(m.mediaItems) ? m.mediaItems : undefined,
    aspectRatio: typeof m.aspectRatio === 'number' && m.aspectRatio > 0 ? m.aspectRatio : 1,
    rating: Number(m.rating ?? 0),
    ratingCount: Number(m.ratingCount ?? 0),
    tags,
    uploaderNickname:
      m.uploader?.username || m.uploaderNickname || fallbackUsername || 'anonim',
    status: m.status,
  };
}

export const PublicProfileScreen: React.FC<PublicProfileScreenProps> = ({
  username,
  onBack,
  onTabPress,
  onSearchTagOrQuery,
  savedMemeIds = [],
  onToggleSaveMeme,
  isAdmin = false,
  onOpenUserProfile,
}) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const [profile, setProfile] = useState<PublicUserProfileResponse | null>(null);
  const [uploadedMemes, setUploadedMemes] = useState<MemeItem[]>([]);
  const [starredMemes, setStarredMemes] = useState<MemeItem[]>([]);
  const [savedMemes, setSavedMemes] = useState<MemeItem[]>([]);
  const [activeTab, setActiveTab] = useState<PublicProfileTab>('uploaded');
  const [isLoading, setIsLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [pages, setPages] = useState<Record<PublicProfileTab, number>>({
    uploaded: 1,
    starred: 1,
    saved: 1,
  });
  const [hasMoreMap, setHasMoreMap] = useState<Record<PublicProfileTab, boolean>>({
    uploaded: false,
    starred: false,
    saved: false,
  });
  const [totals, setTotals] = useState<Record<PublicProfileTab, number>>({
    uploaded: 0,
    starred: 0,
    saved: 0,
  });
  const [loadingMoreTab, setLoadingMoreTab] = useState<PublicProfileTab | null>(null);
  const loadingMoreRef = useRef(false);

  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>({});
  const [activeMeme, setActiveMeme] = useState<MemeItem | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const [detailSlideIndex, setDetailSlideIndex] = useState(0);
  const [userRatings, setUserRatings] = useState<Record<string, number>>({});
  const [blockedUsers, setBlockedUsers] = useState<string[]>(
    getModerationState().blockedUsernames
  );
  const [profileMenuVisible, setProfileMenuVisible] = useState(false);

  useEffect(() => {
    setBlockedUsers(getModerationState().blockedUsernames);
    return subscribeModeration(() => {
      setBlockedUsers(getModerationState().blockedUsernames);
    });
  }, []);

  // Report modal state
  const [reportVisible, setReportVisible] = useState(false);
  const [reportTargetMeme, setReportTargetMeme] = useState<MemeItem | null>(null);
  const [selectedReportReason, setSelectedReportReason] = useState<string>('Uygunsuz / Müstehcen İçerik');
  const [reportDetails, setReportDetails] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Suggest tag modal state
  const [suggestTagVisible, setSuggestTagVisible] = useState(false);
  const [suggestTargetMeme, setSuggestTargetMeme] = useState<MemeItem | null>(null);
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [suggestedTagInput, setSuggestedTagInput] = useState('');
  const [suggestTagError, setSuggestTagError] = useState<string | null>(null);

  // Admin Quick Moderate State
  const [adminEditTarget, setAdminEditTarget] = useState<MemeItem | null>(null);
  const [adminDeleteTarget, setAdminDeleteTarget] = useState<MemeItem | null>(null);

  const loadPublicProfile = useCallback(async () => {
    setIsLoading(true);
    setErrorText(null);
    try {
      const data = await usersApi.getPublicProfile(username);
      setProfile(data);
      const rawUploaded = Array.isArray(data.memes) ? data.memes : [];
      const rawStarred = Array.isArray(data.starredMemes) ? data.starredMemes : [];
      const rawSaved = Array.isArray(data.savedMemes) ? data.savedMemes : [];
      setUploadedMemes(rawUploaded.map((m) => mapPublicMeme(m, data.username)));
      setStarredMemes(rawStarred.map((m) => mapPublicMeme(m, data.username)));
      setSavedMemes(rawSaved.map((m) => mapPublicMeme(m, data.username)));

      const totalUploaded = data.stats?.uploadedCount ?? rawUploaded.length;
      const totalStarred = data.stats?.starredCount ?? rawStarred.length;
      const totalSaved = data.stats?.savedCount ?? rawSaved.length;
      setTotals({
        uploaded: totalUploaded,
        starred: totalStarred,
        saved: totalSaved,
      });
      setPages({ uploaded: 1, starred: 1, saved: 1 });
      setHasMoreMap({
        uploaded: rawUploaded.length < totalUploaded,
        starred: rawStarred.length < totalStarred,
        saved: rawSaved.length < totalSaved,
      });
    } catch (err: any) {
      setErrorText(err?.message || 'Kullanıcı profili yüklenemedi.');
      setProfile(null);
      setUploadedMemes([]);
      setStarredMemes([]);
      setSavedMemes([]);
      setTotals({ uploaded: 0, starred: 0, saved: 0 });
      setPages({ uploaded: 1, starred: 1, saved: 1 });
      setHasMoreMap({ uploaded: false, starred: false, saved: false });
    } finally {
      setIsLoading(false);
    }
  }, [username]);

  useEffect(() => {
    loadPublicProfile();
  }, [loadPublicProfile]);

  const bgPattern: ProfileBgPattern =
    (profile?.profileBgPattern as ProfileBgPattern) || 'sunburst';
  const bgThemeId = profile?.profileBgThemeId || 'ocean_blue';
  const bgTheme =
    PROFILE_BG_THEMES.find((t) => t.id === bgThemeId) || PROFILE_BG_THEMES[0];

  const activeMemes = useMemo(() => {
    if (activeTab === 'starred') return starredMemes;
    if (activeTab === 'saved') return savedMemes;
    return uploadedMemes;
  }, [activeTab, uploadedMemes, starredMemes, savedMemes]);

  const tabItems: CartoonSegmentedTabItem<PublicProfileTab>[] = useMemo(
    () => [
      {
        key: 'uploaded',
        label: 'Eklenen',
        countText: totals.uploaded,
        activeColor: CARTOON_COLORS.yellow,
      },
      {
        key: 'starred',
        label: 'Yıldızlanan',
        countText: `${totals.starred} ★`,
        activeColor: CARTOON_COLORS.orange,
      },
      {
        key: 'saved',
        label: 'Kaydedilen',
        countText: totals.saved,
        activeColor: CARTOON_COLORS.cyan,
      },
    ],
    [totals.uploaded, totals.starred, totals.saved]
  );

  const effectiveWidth = Platform.OS === 'web' && windowWidth > 500 ? 393 : windowWidth;
  const colWidth = Math.max(120, Math.floor((effectiveWidth - 40) / 2));

  const getPinHeight = useCallback(
    (meme: MemeItem, idx: number) => {
      const measured = measuredRatios[meme.id];
      const ratio = measured || meme.aspectRatio || FALLBACK_RATIOS[idx % FALLBACK_RATIOS.length];
      const clampedRatio = Math.max(0.55, Math.min(1.6, ratio));
      return Math.round(colWidth / clampedRatio);
    },
    [colWidth, measuredRatios]
  );

  const { leftColumn, rightColumn } = useMemo(() => {
    const left: { meme: MemeItem; height: number }[] = [];
    const right: { meme: MemeItem; height: number }[] = [];
    let leftH = 0;
    let rightH = 0;

    activeMemes.forEach((meme, idx) => {
      const h = getPinHeight(meme, idx);
      if (leftH <= rightH) {
        left.push({ meme, height: h });
        leftH += h + 38;
      } else {
        right.push({ meme, height: h });
        rightH += h + 38;
      }
    });

    return { leftColumn: left, rightColumn: right };
  }, [activeMemes, getPinHeight]);

  const handleOpenMeme = (meme: MemeItem) => {
    trackMemeDetailOpenAndMaybeShowAd(() => {
      setActiveMeme(meme);
      setDetailSlideIndex(0);
      setDetailVisible(true);
    });
  };

  const handleRateMeme = async (memeId: string, rating: number) => {
    setUserRatings((prev) => ({ ...prev, [memeId]: rating }));
    try {
      const res = await memesApi.rateMeme(memeId, rating);
      if (res && typeof (res as any).rating === 'number') {
        const updateList = (list: MemeItem[]) =>
          list.map((m) =>
            m.id === memeId ? { ...m, rating: (res as any).rating } : m
          );
        setUploadedMemes(updateList);
        setStarredMemes(updateList);
        setSavedMemes(updateList);
      }
    } catch {
      // ignore transient error
    }
  };

  const handleShareMeme = async (meme: MemeItem) => {
    try {
      const formattedTags = (meme.tags || []).map((t) => `#${t}`).join(' ');
      await Share.share({
        message: `${meme.title} (${formattedTags}) — @${meme.uploaderNickname}\n${meme.imageUrl}`,
      });
    } catch {
      // ignore
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTargetMeme || isSubmittingReport) return;
    setIsSubmittingReport(true);
    setReportError(null);
    try {
      await reportsApi.create(
        reportTargetMeme.id,
        selectedReportReason,
        reportDetails.trim() || undefined
      );
      await hideMemeId(
        reportTargetMeme.id,
        reportTargetMeme.title,
        reportTargetMeme.thumbnailUrl || reportTargetMeme.imageUrl,
        reportTargetMeme.mediaType === 'video' ? 'video' : 'image'
      );
      setReportVisible(false);
      setDetailVisible(false);
      setReportDetails('');
      Alert.alert(
        'Teşekkürler 🛡️',
        'Şikayetiniz alındı, içerik akışınızdan kaldırıldı ve 24 saat içinde incelenecektir.'
      );
    } catch (err: any) {
      setReportError(err?.message || 'Şikayet gönderilemedi.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleAddSuggestedTagChip = () => {
    const clean = suggestedTagInput.replace(/^#+/, '').trim().toLowerCase();
    if (clean.length < 2) {
      setSuggestTagError('Etiket en az 2 karakter olmalıdır.');
      return;
    }
    if (!suggestedTags.includes(clean)) {
      setSuggestedTags((prev) => [...prev, clean]);
    }
    setSuggestedTagInput('');
    setSuggestTagError(null);
  };

  const handleSubmitSuggestedTag = async () => {
    if (!suggestTargetMeme) return;
    const cleanInput = suggestedTagInput.replace(/^#+/, '').trim().toLowerCase();
    const tagsToSend =
      cleanInput.length >= 2 && !suggestedTags.includes(cleanInput)
        ? [...suggestedTags, cleanInput]
        : suggestedTags;
    if (tagsToSend.length === 0) {
      setSuggestTagError('Lütfen en az bir etiket ekleyin.');
      return;
    }
    try {
      for (const tag of tagsToSend) {
        await memesApi.suggestTag(suggestTargetMeme.id, tag);
      }
      setSuggestTagVisible(false);
      setSuggestedTags([]);
      setSuggestedTagInput('');
      setSuggestTagError(null);
      Alert.alert('Gönderildi 🏷️', 'Etiket öneriniz onay için iletildi.');
    } catch (err: any) {
      setSuggestTagError(err?.message || 'Etiket önerilemedi.');
    }
  };

  const maxDetailMediaHeight = Math.min(280, Math.round(windowHeight * 0.36));
  const detailMediaWidth = Math.min(312, effectiveWidth - 64);
  const activeRatio = activeMeme
    ? measuredRatios[activeMeme.id] || activeMeme.aspectRatio || 1
    : 1;
  const detailMediaHeight = Math.max(
    140,
    Math.min(maxDetailMediaHeight, Math.round(detailMediaWidth / Math.max(0.55, activeRatio)))
  );

  const cleanUsername = (profile?.username || username).replace(/^@+/, '');
  const uploaderHandle = `@${(activeMeme?.uploaderNickname || cleanUsername).replace(/^@+/, '')}`;
  const uploadedCount = totals.uploaded;

  const loadMoreActiveTab = useCallback(async () => {
    const tab = activeTab;
    if (loadingMoreRef.current || !hasMoreMap[tab] || !profile) return;

    loadingMoreRef.current = true;
    setLoadingMoreTab(tab);
    const nextPage = (pages[tab] || 1) + 1;

    try {
      const targetUser = profile.username || username;
      const res = await usersApi.getPublicProfileMemes(
        targetUser,
        tab,
        nextPage,
        PROFILE_PAGE_SIZE
      );
      const mapped = (Array.isArray(res?.data) ? res.data : []).map((m) =>
        mapPublicMeme(m, targetUser)
      );

      const appendUnique = (prev: MemeItem[]) => {
        const seen = new Set(prev.map((x) => x.id));
        const next = [...prev];
        for (const item of mapped) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            next.push(item);
          }
        }
        return next;
      };

      if (tab === 'uploaded') {
        setUploadedMemes(appendUnique);
      } else if (tab === 'starred') {
        setStarredMemes(appendUnique);
      } else {
        setSavedMemes(appendUnique);
      }

      setPages((prev) => ({ ...prev, [tab]: nextPage }));
      setHasMoreMap((prev) => ({ ...prev, [tab]: Boolean(res?.pagination?.hasMore) }));
      if (typeof res?.pagination?.total === 'number') {
        setTotals((prev) => ({ ...prev, [tab]: res.pagination.total }));
      }
    } catch (err) {
      console.warn('PublicProfile loadMore error:', err);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMoreTab(null);
    }
  }, [activeTab, hasMoreMap, pages, profile, username]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      const distanceFromBottom =
        contentSize.height - (layoutMeasurement.height + contentOffset.y);
      if (distanceFromBottom < 450) {
        void loadMoreActiveTab();
      }
    },
    [loadMoreActiveTab]
  );

  const emptyMessage =
    activeTab === 'starred'
      ? 'Bu kullanıcı henüz hiçbir memeye yıldız vermemiş.'
      : activeTab === 'saved'
      ? 'Bu kullanıcı henüz hiçbir meme kaydetmemiş.'
      : 'Bu kullanıcı henüz herkese açık meme paylaşmamış.';

  return (
    <View style={[styles.container, { backgroundColor: bgTheme.dark }]}>
      <ProfileCustomBackground pattern={bgPattern} themeId={bgThemeId} />

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 20) }]}>
        <Pressable onPress={onBack} style={styles.backBtn} hitSlop={8}>
          <CartoonCornerGloss size="sm" top={2.5} left={3} />
          <ArrowLeft size={22} color="#000000" strokeWidth={3} />
        </Pressable>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            @{cleanUsername}
          </Text>
        </View>

        {!isAdmin && cleanUsername ? (
          <Pressable
            onPress={() => setProfileMenuVisible(true)}
            style={styles.menuBtn}
            hitSlop={8}
            accessibilityLabel="Profil Seçenekleri"
          >
            <CartoonCornerGloss size="sm" top={2.5} left={3} />
            <MoreVertical size={20} color="#000000" strokeWidth={2.8} />
          </Pressable>
        ) : (
          <View style={styles.headerRightSpacer} />
        )}
      </View>

      {isLoading ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={100}
          onScroll={handleScroll}
        >
          <ProfileHeroSkeleton />
        </ScrollView>
      ) : errorText ? (
        <View style={styles.centerBox}>
          <CartoonCard
            borderRadius={20}
            shadowOffset={4}
            bgColor="#FFFFFF"
            contentStyle={{ padding: 24, alignItems: 'center' }}
          >
            <Text style={{ fontSize: 40, marginBottom: 8 }}>😕</Text>
            <Text style={styles.errorTitle}>Profil Bulunamadı</Text>
            <Text style={styles.errorDesc}>{errorText}</Text>
          </CartoonCard>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={100}
          onScroll={handleScroll}
        >
          {/* Profile Hero Card */}
          <CartoonCard
            borderRadius={22}
            shadowOffset={5}
            bgColor="#FFFDF7"
            style={styles.heroCardWrap}
            contentStyle={styles.heroCardInner}
          >
            <View style={styles.heroTopRow}>
              <View
                style={[
                  styles.avatarCircle,
                  { backgroundColor: profile?.avatarBg || CARTOON_COLORS.yellow },
                ]}
              >
                <Text style={styles.avatarEmoji}>{profile?.avatarEmoji || '🐹'}</Text>
              </View>

              <View style={styles.heroInfoCol}>
                <Text style={styles.fullNameText} numberOfLines={1}>
                  {profile?.fullName || cleanUsername}
                </Text>
                <Text style={styles.usernameText} numberOfLines={1}>
                  @{cleanUsername}
                </Text>
              </View>

              <View style={styles.countPill}>
                <ImageIcon size={13} color="#000000" strokeWidth={2.6} />
                <Text style={styles.countPillText}>{uploadedCount} Meme</Text>
              </View>
            </View>

            {profile?.bio ? (
              <Text style={styles.bioText}>{profile.bio}</Text>
            ) : null}

            <ProfileBadgesShowcase
              badges={profile?.badges || []}
              isOwnProfile={false}
              ownerName={profile?.fullName || cleanUsername}
            />

            {/* Segmented Tabs: Eklenen / Yıldızlanan / Kaydedilen */}
            <View style={styles.tabsWrap}>
              <CartoonSegmentedTabs
                tabs={tabItems}
                activeKey={activeTab}
                onChange={setActiveTab}
                containerStyle={{ marginBottom: 0 }}
              />
            </View>
          </CartoonCard>

          {activeMemes.length === 0 ? (
            <View style={styles.emptyMemesBox}>
              <Text style={{ fontSize: 36, marginBottom: 6 }}>🎭</Text>
              <Text style={styles.emptyMemesText}>{emptyMessage}</Text>
            </View>
          ) : (
            <View style={styles.masonryRow}>
              <View style={[styles.masonryCol, { width: colWidth }]}>
                {leftColumn.map(({ meme, height }) => (
                  <MemeMasonryCard
                    key={`${activeTab}-${meme.id}`}
                    meme={meme}
                    cardHeight={height}
                    theme="dark"
                    onPress={() => handleOpenMeme(meme)}
                  />
                ))}
              </View>

              <View style={[styles.masonryCol, { width: colWidth }]}>
                {rightColumn.map(({ meme, height }) => (
                  <MemeMasonryCard
                    key={`${activeTab}-${meme.id}`}
                    meme={meme}
                    cardHeight={height}
                    theme="dark"
                    onPress={() => handleOpenMeme(meme)}
                  />
                ))}
              </View>
            </View>
          )}

          {loadingMoreTab === activeTab ? (
            <View style={{ marginTop: 12 }}>
              <MasonrySkeletonGrid theme="dark" count={2} />
            </View>
          ) : null}
        </ScrollView>
      )}

      <BottomNavBar activeTab="explore" onTabPress={onTabPress} isAdmin={isAdmin} />

      {/* Meme Detail Popup */}
      <ExploreDetailModal
        visible={detailVisible}
        meme={activeMeme}
        uploaderHandle={uploaderHandle}
        userRating={activeMeme ? userRatings[activeMeme.id] || 0 : 0}
        isSaved={Boolean(activeMeme && savedMemeIds.includes(activeMeme.id))}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        mediaWidth={detailMediaWidth}
        mediaHeight={detailMediaHeight}
        maxMediaHeight={maxDetailMediaHeight}
        onClose={() => setDetailVisible(false)}
        onOpenFullscreen={() => {
          setDetailVisible(false);
          setFullscreenVisible(true);
        }}
        onOpenReport={(m) => {
          setDetailVisible(false);
          setReportTargetMeme(m);
          setReportError(null);
          setReportVisible(true);
        }}
        onRate={handleRateMeme}
        onToggleSave={(memeId) => onToggleSaveMeme?.(memeId)}
        onShare={handleShareMeme}
        onSelectTag={(tag) => {
          setDetailVisible(false);
          onSearchTagOrQuery(tag);
        }}
        onOpenTagSuggest={(m) => {
          setDetailVisible(false);
          setSuggestTargetMeme(m);
          setSuggestedTags([]);
          setSuggestedTagInput('');
          setSuggestTagError(null);
          setSuggestTagVisible(true);
        }}
        onMeasureRatio={(memeId, ratio) => {
          setMeasuredRatios((prev) =>
            prev[memeId] ? prev : { ...prev, [memeId]: ratio }
          );
        }}
        onPressUploader={onOpenUserProfile}
        initialSlideIndex={detailSlideIndex}
        onSlideChange={setDetailSlideIndex}
        isAdmin={isAdmin}
        onAdminEdit={(m) => setAdminEditTarget(m)}
        onAdminDelete={(m) => setAdminDeleteTarget(m)}
      />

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
          onSearchTagOrQuery(tag);
        }}
        onOpenTagSuggest={(m) => {
          setFullscreenVisible(false);
          setSuggestTargetMeme(m);
          setSuggestedTags([]);
          setSuggestedTagInput('');
          setSuggestTagError(null);
          setSuggestTagVisible(true);
        }}
        onToggleSave={(memeId) => onToggleSaveMeme?.(memeId)}
        onOpenReport={(m) => {
          setFullscreenVisible(false);
          setReportTargetMeme(m);
          setReportError(null);
          setReportVisible(true);
        }}
        onShare={handleShareMeme}
        onPressUploader={onOpenUserProfile}
        initialSlideIndex={detailSlideIndex}
        onSlideChange={setDetailSlideIndex}
        isAdmin={isAdmin}
      />

      <ExploreReportModal
        visible={reportVisible}
        memeTitle={reportTargetMeme?.title || ''}
        selectedReason={selectedReportReason}
        description={reportDetails}
        error={reportError}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        onSelectReason={(reason) => {
          setSelectedReportReason(reason);
          setReportError(null);
        }}
        onChangeDescription={(val) => {
          setReportDetails(val);
          setReportError(null);
        }}
        onClose={() => setReportVisible(false)}
        onSubmit={handleSubmitReport}
      />

      <ExploreTagSuggestModal
        visible={suggestTagVisible}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        suggestedTags={suggestedTags}
        tagInput={suggestedTagInput}
        error={suggestTagError}
        onChangeTagInput={(val) => {
          setSuggestedTagInput(val);
          setSuggestTagError(null);
        }}
        onAddTag={handleAddSuggestedTagChip}
        onRemoveTag={(tag) =>
          setSuggestedTags((prev) => prev.filter((t) => t !== tag))
        }
        onClose={() => setSuggestTagVisible(false)}
        onSubmit={handleSubmitSuggestedTag}
      />

      <AdminQuickModerateModals
        editTarget={adminEditTarget}
        deleteTarget={adminDeleteTarget}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        onCloseEdit={() => setAdminEditTarget(null)}
        onCloseDelete={() => setAdminDeleteTarget(null)}
        onMemeUpdated={(memeId, updated) => {
          const patch = (list: MemeItem[]) =>
            list.map((m) =>
              m.id === memeId ? { ...m, title: updated.title, tags: updated.tags } : m
            );
          setUploadedMemes(patch);
          setStarredMemes(patch);
          setSavedMemes(patch);
          setActiveMeme((prev) =>
            prev && prev.id === memeId
              ? { ...prev, title: updated.title, tags: updated.tags }
              : prev
          );
        }}
        onMemeDeleted={(memeId) => {
          const hadUp = uploadedMemes.some((m) => m.id === memeId);
          const hadSt = starredMemes.some((m) => m.id === memeId);
          const hadSv = savedMemes.some((m) => m.id === memeId);
          const remove = (list: MemeItem[]) => list.filter((m) => m.id !== memeId);
          setUploadedMemes(remove);
          setStarredMemes(remove);
          setSavedMemes(remove);
          setTotals((prev) => ({
            uploaded: hadUp ? Math.max(0, prev.uploaded - 1) : prev.uploaded,
            starred: hadSt ? Math.max(0, prev.starred - 1) : prev.starred,
            saved: hadSv ? Math.max(0, prev.saved - 1) : prev.saved,
          }));
          setActiveMeme((prev) => (prev && prev.id === memeId ? null : prev));
        }}
      />

      <Modal
        visible={profileMenuVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setProfileMenuVisible(false)}
      >
        <View style={styles.menuBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setProfileMenuVisible(false)}
          />
          <View style={styles.menuShell}>
            <CartoonCard
              borderRadius={22}
              shadowOffset={5}
              bgColor="#FFFFFF"
              showGloss={false}
              contentStyle={styles.menuCardInner}
            >
              <View style={styles.menuHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuTitle}>Seçenekler</Text>
                  <Text style={styles.menuSubtitle} numberOfLines={1}>
                    @{cleanUsername}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setProfileMenuVisible(false)}
                  style={styles.menuCloseBtn}
                  hitSlop={8}
                >
                  <X size={17} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>

              {blockedUsers.includes(cleanUsername.toLowerCase()) ? (
                <CartoonButton
                  label="Engeli Kaldır"
                  onPress={() => {
                    unblockUsername(cleanUsername, true);
                    setProfileMenuVisible(false);
                  }}
                  bgColor={CARTOON_COLORS.green}
                  textColor="#000000"
                  icon={<UserCheck size={16} color="#000000" strokeWidth={2.6} />}
                  borderRadius={14}
                  shadowSize={2.5}
                  style={{ width: '100%', alignSelf: 'stretch' }}
                  faceStyle={{ width: '100%', paddingVertical: 10, paddingHorizontal: 12, justifyContent: 'flex-start' }}
                  textStyle={{ fontSize: 13.5 }}
                />
              ) : (
                <CartoonButton
                  label={`Kullanıcıyı Engelle (@${cleanUsername})`}
                  onPress={() => {
                    setProfileMenuVisible(false);
                    const msg = `@${cleanUsername} kullanıcısını engellemek istiyor musunuz? Tüm gönderileri akışınızdan kaldırılacak.`;
                    if (Platform.OS === 'web' && typeof window !== 'undefined') {
                      if (window.confirm(msg)) {
                        blockUsername(cleanUsername, true);
                        onBack();
                      }
                    } else {
                      Alert.alert('Kullanıcıyı Engelle', msg, [
                        { text: 'Vazgeç', style: 'cancel' },
                        {
                          text: 'Engelle',
                          style: 'destructive',
                          onPress: () => {
                            blockUsername(cleanUsername, true);
                            onBack();
                          },
                        },
                      ]);
                    }
                  }}
                  bgColor="#EF4444"
                  textColor="#FFFFFF"
                  icon={<Ban size={16} color="#FFFFFF" strokeWidth={2.6} />}
                  borderRadius={14}
                  shadowSize={2.5}
                  style={{ width: '100%', alignSelf: 'stretch' }}
                  faceStyle={{ width: '100%', paddingVertical: 10, paddingHorizontal: 12, justifyContent: 'flex-start' }}
                  textStyle={{ fontSize: 13.5 }}
                />
              )}
            </CartoonCard>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10,
    backgroundColor: 'transparent',
    zIndex: 5,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 3,
  },
  headerRightSpacer: {
    width: 42,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  loadingText: {
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
    marginTop: 10,
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  errorTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
    marginBottom: 4,
  },
  errorDesc: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 115,
  },
  heroCardWrap: {
    width: '100%',
    marginBottom: 14,
  },
  heroCardInner: {
    padding: 14,
    backgroundColor: '#FFFDF7',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarEmoji: {
    fontSize: 28,
  },
  heroInfoCol: {
    flex: 1,
    minWidth: 110,
  },
  fullNameText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 17,
    color: '#000000',
  },
  usernameText: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#475569',
    marginTop: 1,
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    flexShrink: 0,
  },
  countPillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  bioText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#334155',
    marginTop: 10,
    lineHeight: 18,
  },
  tabsWrap: {
    marginTop: 12,
  },
  emptyMemesBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
  },
  emptyMemesText: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
  },
  masonryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  masonryCol: {
    flexDirection: 'column',
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  menuShell: {
    width: '100%',
    maxWidth: 340,
  },
  menuCardInner: {
    padding: 15,
  },
  menuHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  menuTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
  },
  menuSubtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  menuCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
