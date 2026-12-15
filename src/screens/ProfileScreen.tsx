import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
  Share,
  Alert,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
  RefreshControl,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Image as ExpoImage } from 'expo-image';
import {
  ArrowLeft,
  Plus,
  Compass,
  Edit3,
  Trash2,
  Clock,
  Settings,
  Bell,
  ShieldAlert,
  Tag,
  CheckCircle2,
  User,
  Play,
} from 'lucide-react-native';
import { ColorfulTitle } from '../components/ColorfulTitle';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import { DeleteAccountModal } from '../components/DeleteAccountModal';
import {
  ProfileCustomBackground,
  ProfileBgPattern,
  ProfileBgTheme,
  PROFILE_BG_THEMES,
  PatternOption,
  PROFILE_PATTERNS,
  getStoredBgSettings,
  saveStoredBgSettings,
} from '../components/profile/ProfileCustomBackground';
import {
  ProfileNotificationItem,
  ProfileNotificationsModal,
  getStoredNotifications,
  saveStoredNotifications,
} from '../components/profile/ProfileNotificationsModal';
import { ProfileSettingsModal } from '../components/profile/ProfileSettingsModal';
import { EditProfileModal } from '../components/profile/EditProfileModal';
import { ProfileMemeDetailModal } from '../components/profile/ProfileMemeDetailModal';
import { ProfileBadgesShowcase } from '../components/profile/ProfileBadgesShowcase';
import {
  syncUserBadgesAndDetectUpgrades,
  triggerBadgeCelebrationPreview,
} from '../services/badgeCelebrationStore';
import { BlockedUsersModal } from '../components/safety/BlockedUsersModal';
import { SafetyContactModal } from '../components/safety/SafetyContactModal';
import { MasonrySkeletonGrid } from '../components/cartoon/CartoonSkeleton';
import {
  AdminHistoryPreviewModal,
  DELETE_REQUEST_REASONS,
  DeleteMemeRequestModal,
  REPORT_REASONS,
  ReportMemeModal,
  SuggestTagModal,
} from '../components/profile/ProfileActionModals';
import {
  CartoonCard,
  CartoonButton,
  CartoonBadge,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import { MemeMasonryCard } from '../components/cartoon/MemeMasonryCard';
import {
  CartoonSegmentedTabs,
  CartoonSegmentedTabItem,
} from '../components/cartoon/CartoonSegmentedTabs';
import { MOCK_MEMES } from '../data/mockMemes';
import { MemeItem } from '../types/meme';

import {
  UserProfile,
  UserBadgeProgress,
  adminApi,
  AdminHistory,
  memesApi,
  reportsApi,
  usersApi,
  resolveMediaUrl,
  isAdminOrCeo,
  isCeoRole,
  getEffectiveAdminPermissions,
} from '../services/api';
import { extractYouTubeVideoId } from '../components/VideoPreviewPlayer';
import { trackMemeDetailOpenAndMaybeShowAd } from '../services/adManager';

export type { ProfileBgPattern, ProfileBgTheme, PatternOption };
export { PROFILE_BG_THEMES, PROFILE_PATTERNS };

interface ProfileScreenProps {
  onBackToHome: () => void;
  onSearchTagOrQuery: (query: string) => void;
  onOpenAddMeme: (defaultTag?: string) => void;
  onTabPress: (tab: TabType) => void;
  userNickname: string;
  onUpdateNickname: (newNickname: string) => void;
  onUpdateUserProfile?: (updated: UserProfile) => void;
  savedMemeIds: string[];
  onToggleSaveMeme: (memeId: string) => void;
  onLogout?: () => void;
  currentUser?: UserProfile | null;
  onOpenDetectiveRequest?: (requestId: string) => void;
  onOpenUserProfile?: (username: string) => void;
  onOpenSettings?: () => void;
}

type ProfileCollectionTab = 'uploaded' | 'starred' | 'saved';

export type AdminCollectionTab = 'approved_memes' | 'deleted_memes' | 'added_tags' | 'reports_history';
export const ADMIN_TAB_ORDER: AdminCollectionTab[] = [
  'approved_memes',
  'deleted_memes',
  'added_tags',
  'reports_history',
];
export const PROFILE_TAB_ORDER: ProfileCollectionTab[] = ['uploaded', 'starred', 'saved'];

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onBackToHome,
  onSearchTagOrQuery,
  onOpenAddMeme,
  onTabPress,
  userNickname,
  onUpdateNickname,
  onUpdateUserProfile,
  savedMemeIds,
  onToggleSaveMeme,
  onLogout,
  currentUser,
  onOpenDetectiveRequest,
  onOpenUserProfile,
  onOpenSettings,
}) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const topInset =
    Platform.OS === 'web' && windowWidth > 500 ? 48 : Math.max(insets.top, 20);
  const modalSafePadding = {
    paddingTop: Math.max(insets.top + 12, 24),
  };

  // User Profile Identity State
  const [fullName, setFullName] = useState(currentUser?.fullName || 'Kullanıcı');
  const [bioText, setBioText] = useState(
    currentUser?.bio || 'Her duruma uygun bir meme mutlaka vardır 🎯 Favori meme koleksiyonum ve kendi yüklediklerim.'
  );
  const [avatarEmoji, setAvatarEmoji] = useState(currentUser?.avatarEmoji || '🐹');
  const [avatarBg, setAvatarBg] = useState(currentUser?.avatarBg || CARTOON_COLORS.yellow);
  const [emailAddress, setEmailAddress] = useState(currentUser?.email || '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    currentUser?.notificationsEnabled ?? true
  );

  useEffect(() => {
    if (currentUser) {
      if (currentUser.fullName) setFullName(currentUser.fullName);
      if (currentUser.email) setEmailAddress(currentUser.email);
      if (currentUser.bio !== undefined) {
        setBioText(
          currentUser.bio ||
            'Her duruma uygun bir meme mutlaka vardır 🎯 Favori meme koleksiyonum ve kendi yüklediklerim.'
        );
      }
      if (currentUser.avatarEmoji) setAvatarEmoji(currentUser.avatarEmoji);
      if (currentUser.avatarBg) setAvatarBg(currentUser.avatarBg);
      if (typeof currentUser.notificationsEnabled === 'boolean') {
        setNotificationsEnabled(currentUser.notificationsEnabled);
      }
    }
  }, [currentUser]);

  // Edit Profile Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [draftFullName, setDraftFullName] = useState(fullName);
  const [draftHandle, setDraftHandle] = useState(userNickname);
  const [draftBio, setDraftBio] = useState(bioText);
  const [draftAvatarEmoji, setDraftAvatarEmoji] = useState(avatarEmoji);
  const [draftAvatarBg, setDraftAvatarBg] = useState(avatarBg);

  // Profile Background Pattern & Color Theme State
  const [profileBgPattern, setProfileBgPattern] = useState<ProfileBgPattern>('sunburst');
  const [profileBgThemeId, setProfileBgThemeId] = useState<string>('ocean_blue');
  const [draftBgPattern, setDraftBgPattern] = useState<ProfileBgPattern>('sunburst');
  const [draftBgThemeId, setDraftBgThemeId] = useState<string>('ocean_blue');

  useEffect(() => {
    if (currentUser?.profileBgPattern || currentUser?.profileBgThemeId) {
      const nextPattern = (currentUser.profileBgPattern as ProfileBgPattern) || 'sunburst';
      const nextThemeId = currentUser.profileBgThemeId || 'ocean_blue';
      setProfileBgPattern(nextPattern);
      setProfileBgThemeId(nextThemeId);
      setDraftBgPattern(nextPattern);
      setDraftBgThemeId(nextThemeId);
      saveStoredBgSettings(nextPattern, nextThemeId);
      return;
    }
    getStoredBgSettings().then(({ pattern, themeId }) => {
      setProfileBgPattern(pattern);
      setProfileBgThemeId(themeId);
      setDraftBgPattern(pattern);
      setDraftBgThemeId(themeId);
    });
  }, [currentUser?.profileBgPattern, currentUser?.profileBgThemeId]);

  // Settings (Gear Icon) Modal State (Password change, notifications, email, etc.)
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [safetyModalVisible, setSafetyModalVisible] = useState(false);
  const [blockedUsersModalVisible, setBlockedUsersModalVisible] = useState(false);
  const [deleteAccountModalVisible, setDeleteAccountModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Notifications (Bell Icon) Modal State & List
  const notificationsUserKey = currentUser?.id || currentUser?.username || userNickname || 'guest';
  const [notificationsModalVisible, setNotificationsModalVisible] = useState(false);
  const [notificationsList, setNotificationsList] = useState<ProfileNotificationItem[]>([]);

  const loadNotifications = useCallback(async () => {
    const localItems = await getStoredNotifications(notificationsUserKey);
    if (!currentUser?.id) {
      setNotificationsList(localItems);
      return;
    }
    try {
      const serverItems = await usersApi.getNotifications();
      const welcomeItem = localItems.find((n) => n.id === 'notif-welcome');
      const serverIds = new Set(serverItems.map((n) => n.id));
      const merged: ProfileNotificationItem[] = [
        ...serverItems,
        ...(welcomeItem && !serverIds.has(welcomeItem.id) ? [welcomeItem] : []),
      ];
      setNotificationsList(merged);
      void saveStoredNotifications(notificationsUserKey, merged);
    } catch {
      setNotificationsList(localItems);
    }
  }, [notificationsUserKey, currentUser?.id]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useFocusEffect(
    useCallback(() => {
      void loadNotifications();
    }, [loadNotifications])
  );

  const updateNotifications = (
    updater: (prev: ProfileNotificationItem[]) => ProfileNotificationItem[]
  ) => {
    setNotificationsList((prev) => {
      const next = updater(prev);
      void saveStoredNotifications(notificationsUserKey, next);
      return next;
    });
  };

  const unreadNotificationsCount = useMemo(
    () => notificationsList.filter((n) => !n.isRead).length,
    [notificationsList]
  );

  const handleOpenNotifications = () => {
    setNotificationsModalVisible(true);
    void loadNotifications();
  };

  const handleMarkAllNotificationsAsRead = () => {
    updateNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (currentUser?.id) {
      void usersApi.markAllNotificationsRead().catch(() => {});
    }
  };

  const handleToggleNotificationRead = (id: string) => {
    const target = notificationsList.find((n) => n.id === id);
    const nextRead = target ? !target.isRead : true;
    updateNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: nextRead } : n))
    );
    if (currentUser?.id && id !== 'notif-welcome') {
      void usersApi.setNotificationRead(id, nextRead).catch(() => {});
    }
  };

  const handleDeleteNotification = (id: string) => {
    updateNotifications((prev) => prev.filter((n) => n.id !== id));
    if (currentUser?.id && id !== 'notif-welcome') {
      void usersApi.deleteNotification(id).catch(() => {});
    }
  };

  const handleClearAllNotifications = () => {
    updateNotifications(() => []);
    if (currentUser?.id) {
      void usersApi.clearNotifications().catch(() => {});
    }
  };

  const handlePressNotification = (item: ProfileNotificationItem) => {
    if (item.targetType === 'detective_request' && item.targetId) {
      if (!item.isRead) {
        updateNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        if (currentUser?.id && item.id !== 'notif-welcome') {
          void usersApi.setNotificationRead(item.id, true).catch(() => {});
        }
      }
      setNotificationsModalVisible(false);
      onOpenDetectiveRequest?.(item.targetId);
      return;
    }

    if (item.targetType === 'meme' && item.targetId) {
      if (!item.isRead) {
        updateNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        if (currentUser?.id && item.id !== 'notif-welcome') {
          void usersApi.setNotificationRead(item.id, true).catch(() => {});
        }
      }
      setNotificationsModalVisible(false);
      const foundMeme = [...liveUploadedMemes, ...liveStarredMemes, ...liveSavedMemes].find(
        (m) => m.id === item.targetId
      );
      if (foundMeme) {
        handleOpenMemeDetail(foundMeme);
      } else {
        onTabPress('explore');
      }
      return;
    }

    handleToggleNotificationRead(item.id);
  };

  const isAdmin = isAdminOrCeo(currentUser?.role);
  const isCeo = isCeoRole(currentUser?.role);
  const [userBadges, setUserBadges] = useState<UserBadgeProgress[]>(
    currentUser?.badges || []
  );

  useEffect(() => {
    if (currentUser?.badges) {
      setUserBadges(currentUser.badges);
    }
  }, [currentUser?.badges]);
  const adminPermissions = useMemo(
    () => getEffectiveAdminPermissions(currentUser),
    [currentUser]
  );
  const visibleAdminTabs = useMemo<AdminCollectionTab[]>(() => {
    const list: AdminCollectionTab[] = [];
    if (adminPermissions.manageUploads) list.push('approved_memes');
    if (adminPermissions.manageDeletes) list.push('deleted_memes');
    if (adminPermissions.manageTags) list.push('added_tags');
    if (adminPermissions.manageReports) list.push('reports_history');
    return list;
  }, [adminPermissions]);

  // Multi-select tag filters in profile
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Active Collection Tab ('uploaded' | 'starred' | 'saved')
  const [activeCollectionTab, setActiveCollectionTab] =
    useState<ProfileCollectionTab>('uploaded');
  const [activeAdminTab, setActiveAdminTab] =
    useState<AdminCollectionTab>('approved_memes');

  // Admin History State
  const [adminHistory, setAdminHistory] = useState<AdminHistory | null>(null);
  const [isLoadingAdminHistory, setIsLoadingAdminHistory] = useState(false);
  const [adminPreviewMedia, setAdminPreviewMedia] = useState<{
    url: string;
    title: string;
    isVideo: boolean;
  } | null>(null);

  const fetchAdminHistory = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoadingAdminHistory(true);
    try {
      const data = await adminApi.getHistory();
      if (data) {
        const normalized: AdminHistory = {
          ...data,
          approvedMemes: (data.approvedMemes || []).map((m) => ({
            ...m,
            mediaUrl: resolveMediaUrl(m.mediaUrl),
            thumbnailUrl: m.thumbnailUrl ? resolveMediaUrl(m.thumbnailUrl) : null,
          })),
          deletedMemes: (data.deletedMemes || []).map((item) => ({
            ...item,
            meme: item.meme
              ? { ...item.meme, mediaUrl: resolveMediaUrl(item.meme.mediaUrl) }
              : item.meme,
          })),
          addedTags: (data.addedTags || []).map((item) => ({
            ...item,
            meme: item.meme
              ? { ...item.meme, mediaUrl: resolveMediaUrl(item.meme.mediaUrl) }
              : item.meme,
          })),
          reportsHistory: (data.reportsHistory || []).map((item) => ({
            ...item,
            meme: item.meme
              ? { ...item.meme, mediaUrl: resolveMediaUrl(item.meme.mediaUrl) }
              : item.meme,
          })),
        };
        setAdminHistory(normalized);
      } else {
        setAdminHistory(data);
      }
    } catch (err) {
      console.warn('Admin history fetch error:', err);
    } finally {
      setIsLoadingAdminHistory(false);
    }
  }, [isAdmin]);

  const isVideoUrl = (url?: string, mediaType?: string) => {
    if (mediaType && mediaType.toLowerCase() === 'video') return true;
    if (!url) return false;
    return Boolean(extractYouTubeVideoId(url)) || /\.(mp4|mov|webm|mkv|avi)(\?.*)?$/i.test(url);
  };

  const renderAdminHistoryThumb = (
    mediaUrl?: string,
    thumbnailUrl?: string | null,
    title?: string
  ) => {
    const resolved = resolveMediaUrl(mediaUrl);
    const resolvedThumb = thumbnailUrl ? resolveMediaUrl(thumbnailUrl) : '';
    const ytId = extractYouTubeVideoId(resolved);
    const isVideo = isVideoUrl(resolved);

    const openPreview = () => {
      if (!resolved) return;
      setAdminPreviewMedia({
        url: resolved,
        title: title || 'Önizleme',
        isVideo,
      });
    };

    if (isVideo) {
      const posterUri = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : resolvedThumb;
      return (
        <Pressable
          onPress={openPreview}
          style={[
            styles.historyThumb as any,
            { backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
          ]}
        >
          {posterUri ? (
            <ExpoImage
              source={{ uri: posterUri }}
              style={styles.historyThumb as any}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: CARTOON_COLORS.yellow,
              borderWidth: 2,
              borderColor: '#000000',
              alignItems: 'center',
              justifyContent: 'center',
              paddingLeft: 2,
            }}
          >
            <Play size={14} color="#000000" fill={CARTOON_COLORS.yellow} strokeWidth={2.5} />
          </View>
        </Pressable>
      );
    }

    return (
      <Pressable onPress={openPreview}>
        <ExpoImage
          source={{ uri: resolvedThumb || resolved }}
          style={styles.historyThumb as any}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
        />
      </Pressable>
    );
  };

  const formatActionDateTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  // Page ScrollView scrollEnabled flag (locked during tabspicker drag to prevent vertical scroll)
  const [pageScrollEnabled, setPageScrollEnabled] = useState(true);

  const switchCollectionTab = useCallback(
    (nextTab: string) => {
      const order: string[] = isAdmin ? visibleAdminTabs : PROFILE_TAB_ORDER;
      if (!order.includes(nextTab)) return;
      if (isAdmin) {
        setActiveAdminTab(nextTab as AdminCollectionTab);
      } else {
        setActiveCollectionTab(nextTab as ProfileCollectionTab);
      }
      setSelectedTags([]);
    },
    [isAdmin, visibleAdminTabs]
  );

  useEffect(() => {
    if (!isAdmin || visibleAdminTabs.length === 0) return;
    if (!visibleAdminTabs.includes(activeAdminTab)) {
      switchCollectionTab(visibleAdminTabs[0]);
    }
  }, [isAdmin, visibleAdminTabs, activeAdminTab, switchCollectionTab]);

  // User's star ratings map (memeId -> 1..5 stars)
  const [userStarRatings, setUserStarRatings] = useState<Record<string, number>>({});

  // Real user collections from backend API
  const PROFILE_PAGE_SIZE = 24;
  const [liveUploadedMemes, setLiveUploadedMemes] = useState<MemeItem[]>([]);
  const [liveStarredMemes, setLiveStarredMemes] = useState<MemeItem[]>([]);
  const [liveSavedMemes, setLiveSavedMemes] = useState<MemeItem[]>([]);
  const [collectionPages, setCollectionPages] = useState<
    Record<'uploaded' | 'starred' | 'saved', number>
  >({ uploaded: 1, starred: 1, saved: 1 });
  const [collectionHasMore, setCollectionHasMore] = useState<
    Record<'uploaded' | 'starred' | 'saved', boolean>
  >({ uploaded: false, starred: false, saved: false });
  const [collectionTotals, setCollectionTotals] = useState<
    Record<'uploaded' | 'starred' | 'saved', number>
  >({ uploaded: 0, starred: 0, saved: 0 });
  const [loadingMoreCollectionTab, setLoadingMoreCollectionTab] = useState<
    'uploaded' | 'starred' | 'saved' | null
  >(null);
  const loadingMoreCollectionRef = useRef(false);
  const [isRefreshingCollections, setIsRefreshingCollections] = useState(false);
  const [isLoadingCollections, setIsLoadingCollections] = useState<boolean>(
    !isAdmin && Boolean(currentUser)
  );

  const hasLoadedCollectionsRef = useRef(false);

  const normalizeCollectionList = useCallback((res: any): MemeItem[] => {
    const arr = Array.isArray(res) ? res : res?.data || [];
    return arr.map((m: any) => ({
      ...m,
      imageUrl: resolveMediaUrl(m.imageUrl || m.mediaUrl),
      thumbnailUrl: m.thumbnailUrl ? resolveMediaUrl(m.thumbnailUrl) : null,
    }));
  }, []);

  const fetchUserCollections = useCallback(async () => {
    if (!currentUser || isAdmin) {
      setIsLoadingCollections(false);
      return;
    }
    if (!hasLoadedCollectionsRef.current) {
      setIsLoadingCollections(true);
    }
    try {
      const [upRes, stRes, svRes, profileRes] = await Promise.all([
        usersApi.getUploadedMemesPage(1, PROFILE_PAGE_SIZE).catch(() => null),
        usersApi.getStarredMemesPage(1, PROFILE_PAGE_SIZE).catch(() => null),
        usersApi.getSavedMemesPage(1, PROFILE_PAGE_SIZE).catch(() => null),
        usersApi.getProfile().catch(() => null),
      ]);
      if (profileRes?.badges) {
        setUserBadges(profileRes.badges);
        if (currentUser?.id) {
          void syncUserBadgesAndDetectUpgrades(
            currentUser.id,
            currentUser.username,
            profileRes.badges
          );
        }
      }
      const up = normalizeCollectionList(upRes);
      const st = normalizeCollectionList(stRes);
      const sv = normalizeCollectionList(svRes);

      hasLoadedCollectionsRef.current = true;
      setLiveUploadedMemes(up);
      setLiveStarredMemes(st);
      setLiveSavedMemes(sv);

      setCollectionPages({ uploaded: 1, starred: 1, saved: 1 });
      setCollectionTotals({
        uploaded: upRes?.pagination?.total ?? profileRes?.stats?.uploadedCount ?? up.length,
        starred: stRes?.pagination?.total ?? profileRes?.stats?.starredCount ?? st.length,
        saved: svRes?.pagination?.total ?? profileRes?.stats?.savedCount ?? sv.length,
      });
      setCollectionHasMore({
        uploaded: Boolean(upRes?.pagination?.hasMore),
        starred: Boolean(stRes?.pagination?.hasMore),
        saved: Boolean(svRes?.pagination?.hasMore),
      });

      const starMap: Record<string, number> = {};
      for (const item of st) {
        if ((item as any).userScore) {
          starMap[item.id] = (item as any).userScore;
        } else if ((item as any).userRating) {
          starMap[item.id] = (item as any).userRating;
        }
      }
      setUserStarRatings(starMap);
    } catch (err) {
      console.warn('Profile collections error:', err);
    } finally {
      setIsLoadingCollections(false);
      setIsRefreshingCollections(false);
    }
  }, [currentUser, isAdmin, normalizeCollectionList]);

  const loadMoreCollectionTab = useCallback(async () => {
    if (isAdmin || isLoadingCollections) return;
    const tab = activeCollectionTab;
    if (loadingMoreCollectionRef.current || !collectionHasMore[tab]) return;

    loadingMoreCollectionRef.current = true;
    setLoadingMoreCollectionTab(tab);
    const nextPage = (collectionPages[tab] || 1) + 1;

    try {
      const res =
        tab === 'uploaded'
          ? await usersApi.getUploadedMemesPage(nextPage, PROFILE_PAGE_SIZE)
          : tab === 'starred'
          ? await usersApi.getStarredMemesPage(nextPage, PROFILE_PAGE_SIZE)
          : await usersApi.getSavedMemesPage(nextPage, PROFILE_PAGE_SIZE);

      const items = normalizeCollectionList(res);
      const appendUnique = (prev: MemeItem[]) => {
        const seen = new Set(prev.map((x) => x.id));
        const next = [...prev];
        for (const item of items) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            next.push(item);
          }
        }
        return next;
      };

      if (tab === 'uploaded') {
        setLiveUploadedMemes(appendUnique);
      } else if (tab === 'starred') {
        setLiveStarredMemes(appendUnique);
        setUserStarRatings((prev) => {
          const next = { ...prev };
          for (const item of items) {
            if ((item as any).userScore) {
              next[item.id] = (item as any).userScore;
            } else if ((item as any).userRating) {
              next[item.id] = (item as any).userRating;
            }
          }
          return next;
        });
      } else {
        setLiveSavedMemes(appendUnique);
      }

      setCollectionPages((prev) => ({ ...prev, [tab]: nextPage }));
      setCollectionHasMore((prev) => ({ ...prev, [tab]: Boolean(res?.pagination?.hasMore) }));
      if (typeof res?.pagination?.total === 'number') {
        setCollectionTotals((prev) => ({ ...prev, [tab]: res.pagination.total }));
      }
    } catch (err) {
      console.warn('Profile loadMore error:', err);
    } finally {
      loadingMoreCollectionRef.current = false;
      setLoadingMoreCollectionTab(null);
    }
  }, [
    activeCollectionTab,
    collectionHasMore,
    collectionPages,
    isAdmin,
    isLoadingCollections,
    normalizeCollectionList,
  ]);

  const handleProfileScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (isAdmin) return;
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      const distanceFromBottom =
        contentSize.height - (layoutMeasurement.height + contentOffset.y);
      if (distanceFromBottom < 450) {
        void loadMoreCollectionTab();
      }
    },
    [isAdmin, loadMoreCollectionTab]
  );

  useFocusEffect(
    useCallback(() => {
      if (isAdmin) {
        fetchAdminHistory();
        usersApi
          .getProfile()
          .then((profileRes) => {
            if (profileRes?.badges) {
              setUserBadges(profileRes.badges);
              if (currentUser?.id) {
                void syncUserBadgesAndDetectUpgrades(
                  currentUser.id,
                  currentUser.username,
                  profileRes.badges
                );
              }
            }
          })
          .catch(() => {});
      } else {
        fetchUserCollections();
      }
    }, [isAdmin, fetchAdminHistory, fetchUserCollections])
  );

  const onRefreshProfile = useCallback(() => {
    setIsRefreshingCollections(true);
    if (isAdmin) {
      fetchAdminHistory();
      usersApi
        .getProfile()
        .then((profileRes) => {
          if (profileRes?.badges) {
            setUserBadges(profileRes.badges);
          }
        })
        .catch(() => {});
    } else {
      fetchUserCollections();
    }
  }, [isAdmin, fetchAdminHistory, fetchUserCollections]);

  // Memes awaiting system approval for deletion
  const [pendingDeleteMemeIds, setPendingDeleteMemeIds] = useState<string[]>([]);
  const [deleteRequestModalVisible, setDeleteRequestModalVisible] = useState(false);
  const [selectedDeleteReason, setSelectedDeleteReason] = useState<string>(
    DELETE_REQUEST_REASONS[0]
  );
  const [deleteNote, setDeleteNote] = useState('');

  // Dynamically measured image aspect ratios (width / height)
  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>({});

  // Detail & Lightbox & Report & Suggest Tag Modals
  const [selectedMeme, setSelectedMeme] = useState<MemeItem>(MOCK_MEMES[0]);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDescription, setReportDescription] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [tagSuggestModalVisible, setTagSuggestModalVisible] = useState(false);
  const [suggestTagInput, setSuggestTagInput] = useState('');
  const [suggestedTagsList, setSuggestedTagsList] = useState<string[]>([]);
  const [suggestTagError, setSuggestTagError] = useState<string | null>(null);

  useEffect(() => {
    const allItems = [...liveUploadedMemes, ...liveStarredMemes, ...liveSavedMemes, ...MOCK_MEMES];
    allItems.forEach((meme) => {
      if (!measuredRatios[meme.id] && meme.imageUrl) {
        Image.getSize(
          meme.imageUrl,
          (w, h) => {
            if (w > 0 && h > 0) {
              setMeasuredRatios((prev) =>
                prev[meme.id] ? prev : { ...prev, [meme.id]: w / h }
              );
            }
          },
          () => {}
        );
      }
    });
  }, [measuredRatios, liveUploadedMemes, liveStarredMemes, liveSavedMemes]);

  // 1) Memes uploaded by current user
  const uploadedMemes = useMemo(() => {
    return liveUploadedMemes;
  }, [liveUploadedMemes]);

  // 2) Memes rated with stars by current user
  const starredMemes = useMemo(() => {
    return liveStarredMemes;
  }, [liveStarredMemes]);

  // 3) Memes saved by current user (Kaydedilme)
  const savedMemes = useMemo(() => {
    return liveSavedMemes;
  }, [liveSavedMemes]);

  // Active tab's base meme list
  const baseCollectionMemes = useMemo(() => {
    if (activeCollectionTab === 'uploaded') return uploadedMemes;
    if (activeCollectionTab === 'starred') return starredMemes;
    return savedMemes;
  }, [activeCollectionTab, uploadedMemes, starredMemes, savedMemes]);

  // All unique tags inside the active collection tab
  const collectionTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const meme of baseCollectionMemes) {
      for (const t of meme.tags || []) {
        tagSet.add(t);
      }
    }
    return Array.from(tagSet);
  }, [baseCollectionMemes]);

  // Move selected tags to the very beginning of the tag bar
  const orderedCollectionTags = useMemo(() => {
    if (selectedTags.length === 0) return collectionTags;
    const remaining = collectionTags.filter(
      (t) => !selectedTags.some((sel) => sel.toLowerCase() === t.toLowerCase())
    );
    return [...selectedTags, ...remaining];
  }, [collectionTags, selectedTags]);

  // Filtered memes according to selectedTags
  const displayedMemes = useMemo(() => {
    if (selectedTags.length === 0) return baseCollectionMemes;
    const scored = baseCollectionMemes
      .map((meme) => {
        const matchCount = selectedTags.filter((selTag) =>
          meme.tags.some((t) => t.toLowerCase() === selTag.toLowerCase())
        ).length;
        return { meme, matchCount };
      })
      .filter((item) => item.matchCount > 0);

    const allMatched = scored.filter(
      (item) => item.matchCount === selectedTags.length
    );
    if (allMatched.length > 0) {
      return allMatched.map((item) => item.meme);
    }
    return scored
      .sort((a, b) => b.matchCount - a.matchCount)
      .map((item) => item.meme);
  }, [baseCollectionMemes, selectedTags]);

  // Split displayedMemes into 2 balanced Pinterest Masonry columns (identical to ExploreScreen)
  const columnWidth = useMemo(() => {
    const containerMax = Math.min(windowWidth - 28, 366);
    return Math.floor((containerMax - 12) / 2);
  }, [windowWidth]);

  const getPinHeight = useCallback(
    (meme: MemeItem): number => {
      const ratio = measuredRatios[meme.id] || meme.aspectRatio || 0.85;
      const clampedRatio = Math.max(0.55, Math.min(1.45, ratio));
      const rawHeight = Math.round(columnWidth / clampedRatio);
      return Math.max(122, Math.min(285, rawHeight));
    },
    [measuredRatios, columnWidth]
  );

  const { leftColumn, rightColumn } = useMemo(() => {
    const left: MemeItem[] = [];
    const right: MemeItem[] = [];
    let leftHeight = 0;
    let rightHeight = 0;

    for (const meme of displayedMemes) {
      const h = getPinHeight(meme) + 42;
      if (leftHeight <= rightHeight) {
        left.push(meme);
        leftHeight += h;
      } else {
        right.push(meme);
        rightHeight += h;
      }
    }
    return { leftColumn: left, rightColumn: right };
  }, [displayedMemes, getPinHeight]);

  const handleToggleTagFilter = (tag: string) => {
    const cleanTag = tag.replace(/^#+/, '').trim();
    setSelectedTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === cleanTag.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.toLowerCase() !== cleanTag.toLowerCase());
      }
      return [...prev, cleanTag];
    });
  };

  const handleOpenMemeDetail = (meme: MemeItem) => {
    if (meme.status === 'PENDING') {
      setSelectedMeme(meme);
      setDetailModalVisible(true);
      return;
    }
    trackMemeDetailOpenAndMaybeShowAd(() => {
      setSelectedMeme(meme);
      setDetailModalVisible(true);
    });
  };

  const handleRateMeme = async (memeId: string, newRating: number) => {
    const applyBackendRating = (res: any) => {
      if (res && typeof res.rating === 'number') {
        const updateList = (list: MemeItem[]) =>
          list.map((m) =>
            m.id === memeId
              ? {
                  ...m,
                  rating: res.rating,
                  ratingCount: typeof res.ratingCount === 'number' ? res.ratingCount : m.ratingCount,
                }
              : m
          );
        setLiveUploadedMemes(updateList);
        setLiveStarredMemes(updateList);
        setLiveSavedMemes(updateList);
      }
    };

    if (newRating === 0) {
      setUserStarRatings((prev) => {
        const next = { ...prev };
        delete next[memeId];
        return next;
      });
      setLiveStarredMemes((prev) => prev.filter((m) => m.id !== memeId));
      setCollectionTotals((prev) => ({
        ...prev,
        starred: Math.max(0, prev.starred - 1),
      }));
      try {
        const res = await memesApi.rateMeme(memeId, 0);
        applyBackendRating(res);
      } catch (err) {
        console.warn('Profile unstar error:', err);
        fetchUserCollections();
      }
      return;
    }

    setUserStarRatings((prev) => ({
      ...prev,
      [memeId]: newRating,
    }));
    try {
      const res = await memesApi.rateMeme(memeId, newRating);
      applyBackendRating(res);
    } catch (err) {
      console.warn('Profile rate error:', err);
    }
  };

  const handleRequestDeleteMeme = (meme: MemeItem) => {
    if (meme.status === 'PENDING') {
      const performDirectDelete = async () => {
        setDetailModalVisible(false);
        try {
          await memesApi.deletePending(meme.id);
          const hadUp = liveUploadedMemes.some((m) => m.id === meme.id);
          const hadSv = liveSavedMemes.some((m) => m.id === meme.id);
          const hadSt = liveStarredMemes.some((m) => m.id === meme.id);
          setLiveUploadedMemes((prev) => prev.filter((m) => m.id !== meme.id));
          setLiveSavedMemes((prev) => prev.filter((m) => m.id !== meme.id));
          setLiveStarredMemes((prev) => prev.filter((m) => m.id !== meme.id));
          setCollectionTotals((prev) => ({
            uploaded: hadUp ? Math.max(0, prev.uploaded - 1) : prev.uploaded,
            saved: hadSv ? Math.max(0, prev.saved - 1) : prev.saved,
            starred: hadSt ? Math.max(0, prev.starred - 1) : prev.starred,
          }));
          Alert.alert(
            'Meme Silindi',
            `"${meme.title}" onay bekleyen listeden doğrudan silindi.`
          );
        } catch (err: any) {
          Alert.alert(
            'Silme Hatası',
            err?.message || 'Meme silinirken bir sorun oluştu.'
          );
        }
      };

      const confirmMsg = `"${meme.title}" henüz onaylanmadı. Yüklemekten vazgeçip bu meme'i doğrudan silmek istiyor musunuz?`;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        if (window.confirm(`Onay Bekleyen Meme'i Sil\n\n${confirmMsg}`)) {
          void performDirectDelete();
        }
      } else {
        Alert.alert("Onay Bekleyen Meme'i Sil", confirmMsg, [
          { text: 'Vazgeç', style: 'cancel' },
          {
            text: 'Sil',
            style: 'destructive',
            onPress: () => {
              void performDirectDelete();
            },
          },
        ]);
      }
      return;
    }

    setSelectedMeme(meme);
    setDetailModalVisible(false);
    setSelectedDeleteReason(DELETE_REQUEST_REASONS[0]);
    setDeleteNote('');
    setDeleteRequestModalVisible(true);
  };

  const handleSubmitDeleteRequest = async () => {
    setPendingDeleteMemeIds((prev) =>
      prev.includes(selectedMeme.id) ? prev : [...prev, selectedMeme.id]
    );
    setDeleteRequestModalVisible(false);
    try {
      await memesApi.deleteRequest(selectedMeme.id, selectedDeleteReason, deleteNote);
    } catch (err) {
      console.warn('Delete request api error:', err);
    }
    Alert.alert(
      'Silme Talebi İletildi ⏳',
      `"${selectedMeme.title}" başlıklı meme için silme talebiniz sistem onayına gönderildi. İncelenip onaylandığında yayından kaldırılacaktır.`
    );
  };

  const handleShareMeme = async (meme: MemeItem) => {
    try {
      const formattedTags = (meme.tags || [])
        .map((t) => `#${t.replace(/^#+/, '')}`)
        .join(' ');
      await Share.share({
        title: meme.title,
        message: `${meme.title} (${formattedTags}) — @${meme.uploaderNickname}\n${meme.imageUrl}`,
        url: meme.imageUrl,
      });
    } catch {
      Alert.alert('Paylaşım Hatası', 'Meme paylaşılırken bir sorun oluştu.');
    }
  };

  const handleOpenEditProfile = () => {
    setDraftFullName(fullName);
    setDraftHandle(userNickname);
    setDraftBio(bioText);
    setDraftAvatarEmoji(avatarEmoji);
    setDraftAvatarBg(avatarBg);
    setDraftBgPattern(profileBgPattern);
    setDraftBgThemeId(profileBgThemeId);
    setEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    const cleanHandle = draftHandle
      .replace(/^@+/, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');

    if (!cleanHandle || cleanHandle.length < 3 || !/^[a-z0-9_]+$/.test(cleanHandle)) {
      Alert.alert(
        'Geçersiz Kullanıcı Adı',
        'Kullanıcı adı en az 3 karakter olmalı ve yalnızca küçük harf, rakam veya alt çizgi (_) içermelidir.'
      );
      return;
    }

    if (currentUser) {
      try {
        const updated = await usersApi.updateProfile({
          username: cleanHandle,
          fullName: draftFullName.trim(),
          bio: draftBio.trim(),
          avatarEmoji: draftAvatarEmoji,
          avatarBg: draftAvatarBg,
          profileBgPattern: draftBgPattern,
          profileBgThemeId: draftBgThemeId,
        });
        const nextHandle = updated?.username || cleanHandle;
        MOCK_MEMES.forEach((m) => {
          if (
            m.uploaderNickname.replace(/^@+/, '').trim().toLowerCase() ===
            userNickname.replace(/^@+/, '').trim().toLowerCase()
          ) {
            m.uploaderNickname = nextHandle;
          }
        });
        if (onUpdateUserProfile && updated) {
          onUpdateUserProfile(updated);
        } else {
          onUpdateNickname(nextHandle);
        }
        setFullName(updated?.fullName || draftFullName.trim() || 'Meme Avcısı');
        setBioText(updated?.bio || draftBio.trim() || 'Her duruma uygun bir meme mutlaka vardır 🎯');
        setAvatarEmoji(updated?.avatarEmoji || draftAvatarEmoji);
        setAvatarBg(updated?.avatarBg || draftAvatarBg);
        setProfileBgPattern(draftBgPattern);
        setProfileBgThemeId(draftBgThemeId);
        saveStoredBgSettings(draftBgPattern, draftBgThemeId);
        setEditModalVisible(false);
        fetchUserCollections();
      } catch (err: any) {
        Alert.alert(
          'Güncellenemedi',
          err?.message || 'Profil güncellenirken bir sorun oluştu.'
        );
      }
      return;
    }

    const oldClean = userNickname.replace(/^@+/, '').trim().toLowerCase();
    if (cleanHandle !== oldClean) {
      MOCK_MEMES.forEach((m) => {
        if (m.uploaderNickname.replace(/^@+/, '').trim().toLowerCase() === oldClean) {
          m.uploaderNickname = cleanHandle;
        }
      });
      onUpdateNickname(cleanHandle);
      fetchUserCollections();
    }

    setFullName(draftFullName.trim() || 'Meme Avcısı');
    setBioText(draftBio.trim() || 'Her duruma uygun bir meme mutlaka vardır 🎯');
    setAvatarEmoji(draftAvatarEmoji);
    setAvatarBg(draftAvatarBg);
    setProfileBgPattern(draftBgPattern);
    setProfileBgThemeId(draftBgThemeId);
    saveStoredBgSettings(draftBgPattern, draftBgThemeId);
    setEditModalVisible(false);
  };

  const handleToggleNotificationsEnabled = () => {
    const nextVal = !notificationsEnabled;
    setNotificationsEnabled(nextVal);
    if (currentUser) {
      usersApi
        .updateProfile({ notificationsEnabled: nextVal })
        .then((updated) => {
          if (onUpdateUserProfile && updated) {
            onUpdateUserProfile(updated);
          }
        })
        .catch(() => {});
    }
  };

  const handleOpenSettings = () => {
    if (onOpenSettings) {
      onOpenSettings();
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordError(null);
    setPasswordMessage(null);
    setSettingsModalVisible(true);
  };

  const handleUpdatePassword = () => {
    setPasswordError(null);
    setPasswordMessage(null);

    if (!currentPassword.trim()) {
      setPasswordError('Lütfen mevcut şifrenizi girin.');
      return;
    }
    if (newPassword.trim().length < 6) {
      setPasswordError('Yeni şifreniz en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Yeni şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordMessage('Şifreniz başarıyla güncellendi! ✅');
  };

  const handleOpenReportModal = (meme: MemeItem) => {
    setSelectedMeme(meme);
    setDetailModalVisible(false);
    setSelectedReason(REPORT_REASONS[0]);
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
      setReportError('Lütfen rapor nedenini kısaca açıklayın.');
      return;
    }
    try {
      await reportsApi.create(selectedMeme.id, selectedReason, reportDescription.trim());
      setReportModalVisible(false);
      Alert.alert(
        'Bildirim Alındı 🚩',
        `"${selectedMeme.title}" başlıklı meme için raporunuz (#${selectedReason}) incelenmek üzere iletildi.`
      );
    } catch (err: any) {
      setReportError(err?.message || 'Rapor gönderilemedi. Lütfen tekrar deneyin.');
    }
  };

  const handleOpenTagSuggestModal = (meme: MemeItem) => {
    if (meme.status === 'PENDING') {
      Alert.alert(
        'Onay Bekliyor ⏳',
        'Henüz onaylanmamış bir meme için etiket önerisi gönderilemez.'
      );
      return;
    }
    setSelectedMeme(meme);
    setDetailModalVisible(false);
    setSuggestTagInput('');
    setSuggestedTagsList([]);
    setSuggestTagError(null);
    setTagSuggestModalVisible(true);
  };

  const addSuggestedTag = (raw: string) => {
    const parts = raw
      .split(',')
      .map((p) => p.replace(/#/g, '').trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setSuggestedTagsList((prev) => {
      const next = [...prev];
      for (const candidate of parts) {
        const existsInSuggested = next.some(
          (t) => t.toLowerCase() === candidate.toLowerCase()
        );
        const existsInMeme = (selectedMeme.tags || []).some(
          (t) => t.toLowerCase() === candidate.toLowerCase()
        );
        if (!existsInSuggested && !existsInMeme) {
          next.push(candidate);
        }
      }
      return next;
    });
    setSuggestTagError(null);
  };

  const handleSubmitTagSuggestions = async () => {
    if (!selectedMeme?.id) return;
    const pendingClean = suggestTagInput.replace(/#/g, '').trim();
    const finalTags = [...suggestedTagsList];
    if (
      pendingClean &&
      !finalTags.some((t) => t.toLowerCase() === pendingClean.toLowerCase())
    ) {
      finalTags.push(pendingClean);
    }

    if (finalTags.length === 0) {
      setSuggestTagError('Lütfen en az bir yeni #etiket ekleyin.');
      return;
    }

    const succeeded: string[] = [];
    const failed: { tag: string; reason: string }[] = [];

    for (const tag of finalTags) {
      try {
        await memesApi.suggestTag(selectedMeme.id, tag);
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

    let msg = `${succeeded.map((t) => `#${t}`).join(', ')} etiket öneriniz incelendikten sonra "${selectedMeme.title}" meme'ine eklenecektir!`;
    if (failed.length > 0) {
      const failedText = failed
        .map((f) => `#${f.tag} (${f.reason})`)
        .join(', ');
      msg += `\n\nGönderilemeyenler: ${failedText}`;
    }
    Alert.alert('Etiket Önerisi Alındı ✨', msg);
  };

  const getFormattedRating = (meme: MemeItem): string => {
    const baseRating = typeof meme.rating === 'number' ? meme.rating : 0;
    const count = typeof meme.ratingCount === 'number' ? meme.ratingCount : 0;
    const userRated = userStarRatings[meme.id];
    const finalScore =
      count === 0 && userRated !== undefined && userRated > 0
        ? userRated
        : baseRating;
    return finalScore.toFixed(1).replace('.', ',');
  };

  const activeMeme = selectedMeme || MOCK_MEMES[0];
  const activeMemeRating =
    userStarRatings[activeMeme.id] !== undefined
      ? userStarRatings[activeMeme.id]
      : Math.round(activeMeme.rating ?? 0);
  const isActiveMemeSaved = savedMemeIds.includes(activeMeme.id);
  const isOwnMeme =
    activeMeme.uploaderNickname.replace(/^@+/, '').trim().toLowerCase() ===
    userNickname.replace(/^@+/, '').trim().toLowerCase();
  const isPendingUpload = activeMeme.status === 'PENDING';
  const isPendingDelete =
    pendingDeleteMemeIds.includes(activeMeme.id) || activeMeme.status === 'PENDING_DELETE';

  // Shared Masonry Card (Explore + Search + Profile)
  const renderMasonryPin = (meme: MemeItem) => {
    const cardHeight = getPinHeight(meme);
    const avgRating = Number(getFormattedRating(meme).replace(',', '.'));
    const isMemePendingUpload = meme.status === 'PENDING';
    const isMemePendingDelete =
      pendingDeleteMemeIds.includes(meme.id) || meme.status === 'PENDING_DELETE';

    return (
      <MemeMasonryCard
        key={meme.id}
        meme={meme}
        cardHeight={cardHeight}
        avgRating={avgRating}
        pendingLabel={
          isMemePendingUpload
            ? 'Onay Bekliyor'
            : isMemePendingDelete
            ? 'Silme Onayı'
            : null
        }
        theme="dark"
        onPress={() => handleOpenMemeDetail(meme)}
      />
    );
  };

  return (
    <View
      style={[
        styles.safeArea,
        {
          paddingTop: topInset,
          backgroundColor:
            (PROFILE_BG_THEMES.find((t) => t.id === profileBgThemeId) || PROFILE_BG_THEMES[0]).dark,
        },
      ]}
    >
      <ProfileCustomBackground pattern={profileBgPattern} themeId={profileBgThemeId} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={pageScrollEnabled}
        scrollEventThrottle={100}
        onScroll={handleProfileScroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshingCollections}
            onRefresh={onRefreshProfile}
            tintColor={CARTOON_COLORS.orange}
            colors={[CARTOON_COLORS.orange]}
          />
        }
      >
        {/* Top Bar: Back Button + Centered "Meme'ini Bul" + Bell & Settings on Right */}
        <View style={styles.topHeaderRow}>
          <Pressable onPress={onBackToHome} style={styles.backBtn}>
            <CartoonCornerGloss size="sm" top={2.5} left={3} />
            <ArrowLeft size={22} color="#000000" strokeWidth={3} />
          </Pressable>

          <Pressable onPress={onBackToHome} style={styles.titleCenter}>
            <ColorfulTitle fontSize={30} />
          </Pressable>

          <View style={styles.headerRightActions}>
            <Pressable
              onPress={handleOpenNotifications}
              style={styles.notificationBellBtn}
            >
              <CartoonCornerGloss size="sm" top={2.5} left={3} />
              <Bell size={20} color="#000000" strokeWidth={2.8} />
              {unreadNotificationsCount > 0 && (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable onPress={handleOpenSettings} style={styles.settingsGearBtn}>
              <CartoonCornerGloss size="sm" top={2.5} left={3} />
              <Settings size={21} color="#000000" strokeWidth={2.8} />
            </Pressable>
          </View>
        </View>

        {/* Cartoon User Profile Identity Card */}
        <CartoonCard
          borderRadius={24}
          shadowOffset={5}
          bgColor="#FFFDF7"
          style={styles.profileCardWrapper}
          contentStyle={styles.profileCardInner}
        >
          {/* Top Row: Avatar + Identity */}
          <View style={styles.profileIdentityRow}>
            <Pressable
              onPress={handleOpenEditProfile}
              style={styles.avatarContainer}
            >
              <View style={styles.avatarShadow} pointerEvents="none" />
              <View style={[styles.avatarCircle, { backgroundColor: avatarBg }]}>
                <CartoonCornerGloss size="sm" top={4} left={6} />
                <Text style={styles.avatarEmojiText}>{avatarEmoji}</Text>
              </View>
              <View style={styles.avatarEditMiniBadge}>
                <Edit3 size={11} color="#000000" strokeWidth={3} />
              </View>
            </Pressable>

            <View style={styles.identityTextColumn}>
              <Text style={styles.profileDisplayName} numberOfLines={1}>
                {fullName}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <View style={styles.handlePill}>
                  <Text style={styles.handlePillText}>@{userNickname}</Text>
                </View>
                {isAdmin && (
                  <View
                    style={[
                      styles.adminRolePill,
                      isCeo && { backgroundColor: CARTOON_COLORS.yellow },
                    ]}
                  >
                    <ShieldAlert
                      size={12}
                      color={isCeo ? '#000000' : '#FFFFFF'}
                      strokeWidth={2.6}
                    />
                    <Text
                      style={[
                        styles.adminRolePillText,
                        isCeo && { color: '#000000' },
                      ]}
                    >
                      {isCeo ? 'CEO 👑' : 'YÖNETİCİ'}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.profileBioText} numberOfLines={3}>
                {bioText}
              </Text>
            </View>
          </View>

          {(!isAdmin || userBadges.some((b) => b.unlockedTier > 0)) && (
            <ProfileBadgesShowcase
              badges={userBadges}
              isOwnProfile
              ownerName={fullName}
            />
          )}

          {/* SwiftUI TabsPickerStyle Segmented Picker right below Bio (shared component) */}
          {(!isAdmin || visibleAdminTabs.length > 0) && (
            <CartoonSegmentedTabs
              tabs={
                (isAdmin
                  ? visibleAdminTabs.map((tabKey): CartoonSegmentedTabItem<string> => {
                      if (tabKey === 'approved_memes') {
                        return {
                          key: tabKey,
                          label: 'Onaylanan',
                          countText: `${adminHistory?.approvedMemes?.length || 0} ✓`,
                          activeColor: CARTOON_COLORS.green,
                        };
                      }
                      if (tabKey === 'deleted_memes') {
                        return {
                          key: tabKey,
                          label: 'Silinen',
                          countText: `${adminHistory?.deletedMemes?.length || 0} 🗑`,
                          activeColor: '#F87171',
                        };
                      }
                      if (tabKey === 'added_tags') {
                        return {
                          key: tabKey,
                          label: 'Etiket',
                          countText: `${adminHistory?.addedTags?.length || 0} 🏷`,
                          activeColor: CARTOON_COLORS.cyan,
                        };
                      }
                      return {
                        key: tabKey,
                        label: 'Rapor',
                        countText: `${adminHistory?.reportsHistory?.length || 0} 🚩`,
                        activeColor: CARTOON_COLORS.orange,
                      };
                    })
                  : [
                      {
                        key: 'uploaded',
                        label: 'Eklediğim',
                        countText: collectionTotals.uploaded || uploadedMemes.length,
                        activeColor: CARTOON_COLORS.yellow,
                      },
                      {
                        key: 'starred',
                        label: 'Yıldızlanan',
                        countText: `${collectionTotals.starred || starredMemes.length} ★`,
                        activeColor: CARTOON_COLORS.cyan,
                      },
                      {
                        key: 'saved',
                        label: 'Kaydedilme',
                        countText: `${collectionTotals.saved || savedMemes.length} 📌`,
                        activeColor: CARTOON_COLORS.green,
                      },
                    ]) as CartoonSegmentedTabItem<string>[]
              }
              activeKey={isAdmin ? activeAdminTab : activeCollectionTab}
              onChange={(key) => switchCollectionTab(key)}
              onDragStateChange={(dragging) => setPageScrollEnabled(!dragging)}
            />
          )}

          {/* Quick Actions inside Profile Card */}
          <View style={styles.profileQuickActionsRow}>
            {isAdmin ? (
              <CartoonButton
                label="Meme Yönetimi"
                onPress={() => onTabPress('admin_manage')}
                bgColor={CARTOON_COLORS.orange}
                icon={<ShieldAlert size={15} color="#000000" strokeWidth={3.2} />}
                borderRadius={16}
                shadowSize={3}
                style={styles.profileAddMemeBtn}
                faceStyle={styles.profileActionFace}
                textStyle={styles.profileActionBtnText}
              />
            ) : (
              <CartoonButton
                label="Yeni Meme Ekle"
                onPress={() => onOpenAddMeme()}
                bgColor={CARTOON_COLORS.green}
                icon={<Plus size={15} color="#000000" strokeWidth={3.2} />}
                borderRadius={16}
                shadowSize={3}
                style={styles.profileAddMemeBtn}
                faceStyle={styles.profileActionFace}
                textStyle={styles.profileActionBtnText}
              />
            )}

            <CartoonButton
              label="Profili Düzenle"
              onPress={handleOpenEditProfile}
              bgColor={CARTOON_COLORS.pastelYellow}
              icon={<Edit3 size={15} color="#000000" strokeWidth={2.8} />}
              borderRadius={16}
              shadowSize={3}
              style={styles.profileEditBtn}
              faceStyle={styles.profileActionFace}
              textStyle={styles.profileActionBtnText}
            />
          </View>

          {/* TODO(REMOVE_BEFORE_BUILD): Geçici @audacious rozet popup önizleme butonu */}
          {(currentUser?.username || '').replace(/^@+/, '').trim().toLowerCase() === 'audacious' && (
            <View style={{ marginTop: 8 }}>
              <CartoonButton
                label="Rozet Popup Önizle ✨"
                onPress={() => triggerBadgeCelebrationPreview(userBadges)}
                bgColor={CARTOON_COLORS.cyan}
                borderRadius={16}
                shadowSize={3}
                style={{ width: '100%', alignSelf: 'stretch' }}
                faceStyle={styles.profileActionFace}
                textStyle={styles.profileActionBtnText}
              />
            </View>
          )}
        </CartoonCard>

        {/* ADMIN HISTORY FEED (When User is Admin) OR USER COLLECTION GRID */}
        {isAdmin ? (
          <View style={styles.adminHistoryContainer}>
            {isLoadingAdminHistory ? (
              <View style={{ paddingTop: 6 }}>
                <MasonrySkeletonGrid theme="dark" count={4} />
              </View>
            ) : activeAdminTab === 'approved_memes' ? (
              /* ================= ONAYLANAN MEMELER GEÇMİŞİ ================= */
              (!adminHistory?.approvedMemes || adminHistory.approvedMemes.length === 0) ? (
                <CartoonCard
                  borderRadius={20}
                  shadowOffset={4}
                  bgColor={CARTOON_COLORS.pastelYellow}
                  style={styles.emptyStateWrapper}
                  contentStyle={styles.emptyStateCard}
                >
                  <Text style={styles.emptyStateTitle}>Henüz Onaylanan Meme Yok!</Text>
                  <Text style={styles.emptyStateDesc}>Onaylanan tüm memeler işlem tarihiyle birlikte burada tutulur.</Text>
                </CartoonCard>
              ) : (
                adminHistory.approvedMemes.map((m) => (
                  <CartoonCard
                    key={m.id}
                    borderRadius={20}
                    shadowOffset={4}
                    bgColor="#FFFFFF"
                    style={styles.historyCardWrapper}
                    contentStyle={styles.historyCardContent}
                  >
                    <View style={styles.historyRow}>
                      {m.mediaUrl ? (
                        renderAdminHistoryThumb(m.mediaUrl, m.thumbnailUrl, m.title)
                      ) : (
                        <View style={[styles.historyThumb as any, { backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }]}>
                          <CheckCircle2 size={20} color="#94A3B8" />
                        </View>
                      )}
                      <View style={styles.historyInfo}>
                        <View style={styles.historyBadgeRow}>
                          <View style={[styles.historyStatusPill, { backgroundColor: '#DCFCE7', borderColor: '#86EFAC' }]}>
                            <CheckCircle2 size={12} color="#15803D" strokeWidth={2.6} />
                            <Text style={[styles.historyStatusText, { color: '#15803D' }]}>Onaylandı</Text>
                          </View>
                        </View>
                        <Text style={styles.historyTitle}>{m.title}</Text>
                        <View style={styles.historyMetaRow}>
                          <User size={12} color="#64748B" />
                          <Text style={styles.historyMetaText}>@{m.uploader.username}</Text>
                        </View>
                        <View style={styles.historyDateRow}>
                          <Clock size={12} color="#D97706" />
                          <Text style={styles.historyDateText}>Onay Zamanı: {formatActionDateTime(m.approvedAt)}</Text>
                        </View>
                      </View>
                    </View>
                  </CartoonCard>
                ))
              )
            ) : activeAdminTab === 'deleted_memes' ? (
              /* ================= SİLİNEN MEMELER GEÇMİŞİ ================= */
              (!adminHistory?.deletedMemes || adminHistory.deletedMemes.length === 0) ? (
                <CartoonCard
                  borderRadius={20}
                  shadowOffset={4}
                  bgColor={CARTOON_COLORS.pastelYellow}
                  style={styles.emptyStateWrapper}
                  contentStyle={styles.emptyStateCard}
                >
                  <Text style={styles.emptyStateTitle}>Henüz Silinen Meme Kaydı Yok!</Text>
                  <Text style={styles.emptyStateDesc}>Onaylanıp silinen memeler işlem tarihi ve gerekçesiyle burada listelenir.</Text>
                </CartoonCard>
              ) : (
                adminHistory.deletedMemes.map((item) => (
                  <CartoonCard
                    key={item.id}
                    borderRadius={20}
                    shadowOffset={4}
                    bgColor="#FFFFFF"
                    style={styles.historyCardWrapper}
                    contentStyle={styles.historyCardContent}
                  >
                    <View style={styles.historyRow}>
                      {item.meme?.mediaUrl ? (
                        renderAdminHistoryThumb(
                          item.meme.mediaUrl,
                          (item.meme as any).thumbnailUrl,
                          item.meme.title
                        )
                      ) : (
                        <View style={[styles.historyThumb, { backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' }]}>
                          <Trash2 size={24} color="#DC2626" />
                        </View>
                      )}
                      <View style={styles.historyInfo}>
                        <View style={styles.historyBadgeRow}>
                          <View style={[styles.historyStatusPill, { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' }]}>
                            <Trash2 size={12} color="#B91C1C" strokeWidth={2.6} />
                            <Text style={[styles.historyStatusText, { color: '#B91C1C' }]}>Silindi</Text>
                          </View>
                        </View>
                        <Text style={styles.historyTitle}>{item.meme?.title || 'Silinen Meme'}</Text>
                        <View style={styles.historyReasonBox}>
                          <Text style={styles.historyReasonLabel}>Neden: {item.reason}</Text>
                        </View>
                        {item.note ? (
                          <Text style={styles.historyNoteText} numberOfLines={2}>Not: {item.note}</Text>
                        ) : null}
                        <View style={styles.historyMetaRow}>
                          <User size={12} color="#64748B" />
                          <Text style={styles.historyMetaText}>Talep Eden: @{item.user.username}</Text>
                        </View>
                        <View style={styles.historyDateRow}>
                          <Clock size={12} color="#DC2626" />
                          <Text style={styles.historyDateText}>Silinme Zamanı: {formatActionDateTime(item.updatedAt)}</Text>
                        </View>
                      </View>
                    </View>
                  </CartoonCard>
                ))
              )
            ) : activeAdminTab === 'added_tags' ? (
              /* ================= EKLENEN / REDDEDİLEN ETİKETLER GEÇMİŞİ ================= */
              (!adminHistory?.addedTags || adminHistory.addedTags.length === 0) ? (
                <CartoonCard
                  borderRadius={20}
                  shadowOffset={4}
                  bgColor={CARTOON_COLORS.pastelYellow}
                  style={styles.emptyStateWrapper}
                  contentStyle={styles.emptyStateCard}
                >
                  <Text style={styles.emptyStateTitle}>Henüz Etiket İşlem Kaydı Yok!</Text>
                  <Text style={styles.emptyStateDesc}>Onaylanan ve reddedilen etiket önerileri işlem zamanıyla burada tutulur.</Text>
                </CartoonCard>
              ) : (
                adminHistory.addedTags.map((item) => {
                  const isApproved = item.status === 'APPROVED';
                  return (
                    <CartoonCard
                      key={item.id}
                      borderRadius={20}
                      shadowOffset={4}
                      bgColor="#FFFFFF"
                      style={styles.historyCardWrapper}
                      contentStyle={styles.historyCardContent}
                    >
                      <View style={styles.historyRow}>
                        {renderAdminHistoryThumb(
                          item.meme.mediaUrl,
                          (item.meme as any).thumbnailUrl,
                          item.meme.title
                        )}
                        <View style={styles.historyInfo}>
                          <View style={styles.historyBadgeRow}>
                            <View
                              style={[
                                styles.historyStatusPill,
                                isApproved
                                  ? { backgroundColor: '#E0F2FE', borderColor: '#7DD3FC' }
                                  : { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' },
                              ]}
                            >
                              <Tag size={12} color={isApproved ? '#0284C7' : '#DC2626'} strokeWidth={2.6} />
                              <Text
                                style={[
                                  styles.historyStatusText,
                                  { color: isApproved ? '#0284C7' : '#DC2626' },
                                ]}
                              >
                                {isApproved ? 'Etiket Eklendi' : 'Etiket Reddedildi'}
                              </Text>
                            </View>
                          </View>
                          <View
                            style={[
                              styles.tagHighlightRow,
                              !isApproved && { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
                            ]}
                          >
                            <Text
                              style={[
                                styles.tagHighlightText,
                                !isApproved && { color: '#B91C1C' },
                              ]}
                            >
                              #{item.tagName}
                            </Text>
                          </View>
                          <Text style={styles.historyTitle} numberOfLines={1}>{item.meme.title}</Text>
                          <View style={styles.historyMetaRow}>
                            <User size={12} color="#64748B" />
                            <Text style={styles.historyMetaText}>Öneren: @{item.user.username}</Text>
                          </View>
                          <View style={styles.historyDateRow}>
                            <Clock size={12} color={isApproved ? '#0284C7' : '#DC2626'} />
                            <Text style={styles.historyDateText}>
                              {isApproved ? 'Eklenme Zamanı' : 'Reddedilme Zamanı'}: {formatActionDateTime(item.updatedAt)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </CartoonCard>
                  );
                })
              )
            ) : (
                /* ================= RAPORLARIN GEÇMİŞİ ================= */
                (!adminHistory?.reportsHistory || adminHistory.reportsHistory.length === 0) ? (
                  <CartoonCard
                    borderRadius={20}
                    shadowOffset={4}
                    bgColor={CARTOON_COLORS.pastelYellow}
                    style={styles.emptyStateWrapper}
                    contentStyle={styles.emptyStateCard}
                  >
                    <Text style={styles.emptyStateTitle}>Henüz Sonuçlanan Rapor Yok!</Text>
                    <Text style={styles.emptyStateDesc}>Çözülen veya kapatılan şikayetler işlem zamanıyla burada listelenir.</Text>
                  </CartoonCard>
                ) : (
                  adminHistory.reportsHistory.map((rep) => {
                    const isResolved = rep.status === 'RESOLVED';
                    return (
                      <CartoonCard
                        key={rep.id}
                        borderRadius={20}
                        shadowOffset={4}
                        bgColor="#FFFFFF"
                        style={styles.historyCardWrapper}
                        contentStyle={styles.historyCardContent}
                      >
                        <View style={styles.historyRow}>
                          {renderAdminHistoryThumb(
                            rep.meme.mediaUrl,
                            (rep.meme as any).thumbnailUrl,
                            rep.meme.title
                          )}
                          <View style={styles.historyInfo}>
                            <View style={styles.historyBadgeRow}>
                              <View
                                style={[
                                  styles.historyStatusPill,
                                  isResolved
                                    ? { backgroundColor: '#DCFCE7', borderColor: '#86EFAC' }
                                    : { backgroundColor: '#F1F5F9', borderColor: '#CBD5E1' },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.historyStatusText,
                                    isResolved ? { color: '#15803D' } : { color: '#475569' },
                                  ]}
                                >
                                  {isResolved ? 'Çözüldü ✅' : 'Geçersiz Sayıldı ✕'}
                                </Text>
                              </View>
                            </View>
                            <Text style={styles.historyTitle}>{rep.meme.title}</Text>
                            <View style={[styles.historyReasonBox, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                              <Text style={[styles.historyReasonLabel, { color: '#92400E' }]}>
                                Şikayet: {rep.reason}
                              </Text>
                            </View>
                            {rep.description ? (
                              <Text style={styles.historyNoteText} numberOfLines={2}>Açıklama: {rep.description}</Text>
                            ) : null}
                            <View style={styles.historyMetaRow}>
                              <User size={12} color="#64748B" />
                              <Text style={styles.historyMetaText}>Raporlayan: @{rep.reporter.username}</Text>
                            </View>
                            <View style={styles.historyDateRow}>
                              <Clock size={12} color="#64748B" />
                              <Text style={styles.historyDateText}>İşlem Zamanı: {formatActionDateTime(rep.updatedAt)}</Text>
                            </View>
                          </View>
                        </View>
                      </CartoonCard>
                    );
                  })
                )
              )}
          </View>
        ) : (
          /* Regular User Collection: Tags + Pinterest Masonry Grid */
          <>
            {orderedCollectionTags.length > 0 && (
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
                {orderedCollectionTags.map((tag, idx) => {
                  const isTagSelected = selectedTags.some(
                    (t) => t.toLowerCase() === tag.toLowerCase()
                  );
                  return (
                    <CartoonBadge
                      key={`profile-tag-${tag}`}
                      tag={tag}
                      index={idx}
                      selected={isTagSelected}
                      onPress={() => handleToggleTagFilter(tag)}
                    />
                  );
                })}
              </ScrollView>
            )}

            {/* Pinterest Staggered 2-Column Masonry Grid (Exact match with ExploreScreen) */}
            <View style={{ width: '100%', alignItems: 'center' }}>
              {isLoadingCollections ? (
                <MasonrySkeletonGrid theme="dark" count={4} />
              ) : displayedMemes.length === 0 ? (
                <CartoonCard
                  borderRadius={20}
                  shadowOffset={4}
                  bgColor={CARTOON_COLORS.pastelYellow}
                  style={styles.emptyStateWrapper}
                  contentStyle={styles.emptyStateCard}
                >
                  <Text style={styles.emptyStateTitle}>
                    {activeCollectionTab === 'uploaded'
                      ? 'Henüz eklediğin bir meme yok!'
                      : activeCollectionTab === 'starred'
                      ? 'Henüz yıldızladığın bir meme yok!'
                      : 'Henüz kaydedilen bir meme yok!'}
                  </Text>
                  <Text style={styles.emptyStateDesc}>
                    {activeCollectionTab === 'uploaded'
                      ? 'Hemen kendi meme’ini yükleyip koleksiyonunu başlatabilirsin.'
                      : 'Keşfet veya Arama ekranından beğendiğin memeleri kaydedebilirsin.'}
                  </Text>
                  <CartoonButton
                    label={
                      activeCollectionTab === 'uploaded'
                        ? 'Yeni Meme Ekle'
                        : 'Keşfet’e Göz At'
                    }
                    onPress={() =>
                      activeCollectionTab === 'uploaded'
                        ? onOpenAddMeme(selectedTags[0] || '')
                        : onTabPress('explore')
                    }
                    bgColor={activeCollectionTab === 'uploaded' ? CARTOON_COLORS.green : CARTOON_COLORS.cyan}
                    icon={
                      activeCollectionTab === 'uploaded' ? (
                        <Plus size={16} color="#000000" strokeWidth={3} />
                      ) : (
                        <Compass size={17} color="#000000" strokeWidth={2.8} />
                      )
                    }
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
                <View style={styles.masonryContainer}>
                  <View style={styles.masonryColumn}>
                    {leftColumn.map(renderMasonryPin)}
                  </View>
                  <View style={styles.masonryColumn}>
                    {rightColumn.map(renderMasonryPin)}
                  </View>
                </View>
              )}

              {loadingMoreCollectionTab === activeCollectionTab ? (
                <View style={{ marginTop: 12, width: '100%' }}>
                  <MasonrySkeletonGrid theme="dark" count={2} />
                </View>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>

      <ProfileSettingsModal
        visible={settingsModalVisible}
        modalSafePadding={modalSafePadding}
        userNickname={userNickname}
        userEmail={currentUser?.email}
        emailAddress={emailAddress}
        onChangeEmail={setEmailAddress}
        currentPassword={currentPassword}
        onChangeCurrentPassword={(v) => {
          setCurrentPassword(v);
          setPasswordError(null);
          setPasswordMessage(null);
        }}
        newPassword={newPassword}
        onChangeNewPassword={(v) => {
          setNewPassword(v);
          setPasswordError(null);
          setPasswordMessage(null);
        }}
        confirmNewPassword={confirmNewPassword}
        onChangeConfirmNewPassword={(v) => {
          setConfirmNewPassword(v);
          setPasswordError(null);
          setPasswordMessage(null);
        }}
        passwordError={passwordError}
        passwordMessage={passwordMessage}
        onUpdatePassword={handleUpdatePassword}
        notificationsEnabled={notificationsEnabled}
        onToggleNotifications={handleToggleNotificationsEnabled}
        isAdmin={isAdmin}
        onLogout={() => {
          setSettingsModalVisible(false);
          if (onLogout) {
            onLogout();
          } else {
            Alert.alert(
              'Çıkış Yapıldı 👋',
              'Oturumunuz güvenli bir şekilde kapatıldı.'
            );
          }
        }}
        onRequestDeleteAccount={() => {
          setSettingsModalVisible(false);
          setDeleteAccountModalVisible(true);
        }}
        onOpenBlockedUsers={() => {
          setSettingsModalVisible(false);
          setTimeout(() => setBlockedUsersModalVisible(true), 120);
        }}
        onOpenSafety={() => {
          setSettingsModalVisible(false);
          setTimeout(() => setSafetyModalVisible(true), 120);
        }}
        onClose={() => setSettingsModalVisible(false)}
      />

      {!isAdmin && (
        <DeleteAccountModal
          visible={deleteAccountModalVisible}
          username={userNickname}
          onClose={() => setDeleteAccountModalVisible(false)}
          onDeleted={() => {
            setDeleteAccountModalVisible(false);
            if (onLogout) onLogout();
            Alert.alert(
              'Hesap Silindi',
              'Hesabınız pasife alındı ve tüm aktiviteleriniz geçersiz kılındı.'
            );
          }}
        />
      )}

      <BlockedUsersModal
        visible={blockedUsersModalVisible}
        onClose={() => setBlockedUsersModalVisible(false)}
      />

      <SafetyContactModal
        visible={safetyModalVisible}
        onClose={() => setSafetyModalVisible(false)}
      />

      <ProfileNotificationsModal
        visible={notificationsModalVisible}
        modalSafePadding={modalSafePadding}
        notificationsList={notificationsList}
        unreadCount={unreadNotificationsCount}
        notificationsEnabled={notificationsEnabled}
        onClose={() => setNotificationsModalVisible(false)}
        onMarkAllRead={handleMarkAllNotificationsAsRead}
        onClearAll={handleClearAllNotifications}
        onToggleRead={handleToggleNotificationRead}
        onPressNotification={handlePressNotification}
        onDelete={handleDeleteNotification}
        onToggleNotificationsEnabled={handleToggleNotificationsEnabled}
      />

      <EditProfileModal
        visible={editModalVisible}
        modalSafePadding={modalSafePadding}
        draftBgPattern={draftBgPattern}
        onSelectBgPattern={setDraftBgPattern}
        draftBgThemeId={draftBgThemeId}
        onSelectBgThemeId={setDraftBgThemeId}
        draftAvatarEmoji={draftAvatarEmoji}
        onSelectAvatarEmoji={setDraftAvatarEmoji}
        draftAvatarBg={draftAvatarBg}
        onSelectAvatarBg={setDraftAvatarBg}
        draftFullName={draftFullName}
        onChangeFullName={setDraftFullName}
        draftHandle={draftHandle}
        onChangeHandle={setDraftHandle}
        draftBio={draftBio}
        onChangeBio={setDraftBio}
        onSave={handleSaveProfile}
        onClose={() => setEditModalVisible(false)}
      />

      <ProfileMemeDetailModal
        activeMeme={activeMeme}
        detailVisible={detailModalVisible}
        fullscreenVisible={fullscreenVisible}
        modalSafePadding={modalSafePadding}
        windowHeight={windowHeight}
        insetsTop={insets.top}
        insetsBottom={insets.bottom}
        isVideo={isVideoUrl(activeMeme.imageUrl, activeMeme.mediaType)}
        isSaved={isActiveMemeSaved}
        isOwnMeme={isOwnMeme}
        isUploadedTab={activeCollectionTab === 'uploaded'}
        isPendingUpload={isPendingUpload}
        isPendingDelete={isPendingDelete}
        activeMemeRating={activeMemeRating}
        onCloseDetail={() => setDetailModalVisible(false)}
        onOpenFullscreen={() => {
          setDetailModalVisible(false);
          setFullscreenVisible(true);
        }}
        onCloseFullscreen={() => setFullscreenVisible(false)}
        onRateMeme={handleRateMeme}
        onToggleSaveMeme={onToggleSaveMeme}
        onShareMeme={handleShareMeme}
        onTagPress={(tag) => {
          setDetailModalVisible(false);
          onSearchTagOrQuery(tag);
        }}
        onOpenSuggestTag={handleOpenTagSuggestModal}
        onOpenReport={handleOpenReportModal}
        onRequestDelete={handleRequestDeleteMeme}
        onPressUploader={onOpenUserProfile}
        isAdmin={isAdmin}
      />

      <DeleteMemeRequestModal
        visible={deleteRequestModalVisible}
        memeTitle={activeMeme.title}
        modalSafePadding={modalSafePadding}
        selectedReason={selectedDeleteReason}
        onSelectReason={setSelectedDeleteReason}
        note={deleteNote}
        onChangeNote={setDeleteNote}
        onSubmit={handleSubmitDeleteRequest}
        onClose={() => setDeleteRequestModalVisible(false)}
      />

      <AdminHistoryPreviewModal
        preview={adminPreviewMedia}
        insetsTop={insets.top}
        windowHeight={windowHeight}
        onClose={() => setAdminPreviewMedia(null)}
      />

      <ReportMemeModal
        visible={reportModalVisible}
        memeTitle={activeMeme.title}
        modalSafePadding={modalSafePadding}
        selectedReason={selectedReason}
        onSelectReason={(reason) => {
          setSelectedReason(reason);
          setReportError(null);
        }}
        description={reportDescription}
        onChangeDescription={(val) => {
          setReportDescription(val);
          setReportError(null);
        }}
        errorText={reportError}
        onSubmit={handleSubmitReport}
        onClose={() => setReportModalVisible(false)}
      />

      <SuggestTagModal
        visible={tagSuggestModalVisible}
        modalSafePadding={modalSafePadding}
        suggestedTags={suggestedTagsList}
        tagInput={suggestTagInput}
        onChangeTagInput={(val) => {
          setSuggestTagInput(val);
          setSuggestTagError(null);
        }}
        onAddTag={addSuggestedTag}
        onRemoveTag={(tag) =>
          setSuggestedTagsList((prev) => prev.filter((t) => t !== tag))
        }
        errorText={suggestTagError}
        onSubmit={handleSubmitTagSuggestions}
        onClose={() => setTagSuggestModalVisible(false)}
      />

      <BottomNavBar activeTab="profile" onTabPress={onTabPress} isAdmin={isAdmin} />
    </View>
  );
};

const styles = StyleSheet.create({
  adminRolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  adminRolePillText: {
    ...CARTOON_FONTS.bold,
    fontSize: 10,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  adminHistoryContainer: {
    width: '100%',
    maxWidth: 366,
    gap: 10,
    marginTop: 10,
    paddingBottom: 20,
  },
  adminHistoryLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#000000',
  },
  adminHistoryLoadingText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 14,
    color: '#475569',
    marginTop: 10,
  },
  historyCardWrapper: {
    width: '100%',
    marginBottom: 4,
  },
  historyCardContent: {
    padding: 12,
  },
  historyRow: {
    flexDirection: 'row',
    gap: 12,
  },
  historyThumb: {
    width: 82,
    height: 82,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#E2E8F0',
  },
  historyInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  historyBadgeRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  historyStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  historyStatusText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
  },
  historyTitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#000000',
    lineHeight: 18,
  },
  historyReasonBox: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    alignSelf: 'flex-start',
    marginVertical: 3,
  },
  historyReasonLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#B91C1C',
  },
  historyNoteText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#475569',
    marginVertical: 2,
    lineHeight: 14,
  },
  historyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  historyMetaText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#64748B',
  },
  historyDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  historyDateText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#1E293B',
  },
  tagHighlightRow: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#7DD3FC',
    alignSelf: 'flex-start',
    marginVertical: 2,
  },
  tagHighlightText: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#0284C7',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 120,
    alignItems: 'center',
  },
  topHeaderRow: {
    width: '100%',
    maxWidth: 366,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    minHeight: 40,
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
  },
  titleCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateY: Platform.OS === 'ios' ? 4 : 0 }],
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationBellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    borderWidth: 1.8,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#FFFFFF',
    lineHeight: 12,
  },
  settingsGearBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCardWrapper: {
    width: '100%',
    maxWidth: 366,
    marginBottom: 12,
  },
  profileCardInner: {
    padding: 16,
  },
  profileIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
    position: 'relative',
  },
  avatarContainer: {
    width: 76,
    height: 76,
    position: 'relative',
  },
  avatarShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    borderRadius: 38,
    backgroundColor: '#000000',
  },
  avatarCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarEmojiText: {
    fontSize: 36,
  },
  avatarEditMiniBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  identityTextColumn: {
    flex: 1,
    alignItems: 'flex-start',
  },
  profileDisplayName: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 20,
    color: '#000000',
  },
  handlePill: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 1,
    marginTop: 2,
    marginBottom: 5,
  },
  handlePillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  profileBioText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#334155',
  },
  profileQuickActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  profileAddMemeBtn: {
    flex: 1,
    alignSelf: 'stretch',
    marginBottom: 4,
  },
  profileEditBtn: {
    flex: 1,
    alignSelf: 'stretch',
    marginBottom: 4,
  },
  profileActionFace: {
    width: '100%',
    height: 42,
    paddingVertical: 0,
    paddingHorizontal: 8,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileActionBtnText: {
    fontSize: 13,
    textAlign: 'center',
  },
  collectionTabsRow: {
    width: '100%',
    maxWidth: 366,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  collectionTabWrap: {
    flex: 1,
    position: 'relative',
  },
  collectionTabShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: -3,
    bottom: -3,
    borderRadius: 14,
    backgroundColor: '#000000',
  },
  collectionTabShadowActive: {
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
  },
  collectionTabFace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 38,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 6,
  },
  collectionTabText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11.5,
    color: '#000000',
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
    backgroundColor: CARTOON_COLORS.pastelPink,
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 11,
    paddingVertical: 4,
    marginBottom: 4,
    marginRight: 4,
  },
  activeTagClearText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#000000',
  },
  /* Exact ExploreScreen Masonry Pin Styles */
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
