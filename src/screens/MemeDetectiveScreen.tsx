import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  BackHandler,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Search, Plus, X } from 'lucide-react-native';
import { ImageLightboxModal } from '../components/ImageLightboxModal';
import {
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import { DetectiveRequestCard } from '../components/detective/DetectiveRequestCard';
import { DetectiveDetailOverlay } from '../components/detective/DetectiveDetailOverlay';
import { DetectiveLinkModal } from '../components/detective/DetectiveLinkModal';
import { DetectiveNewRequestModal } from '../components/detective/DetectiveNewRequestModal';
import { DetectiveSystemMemePickerModal } from '../components/detective/DetectiveSystemMemePickerModal';
import { MemeSafetyMenu } from '../components/safety/MemeSafetyMenu';
import { DetectiveSkeletonList } from '../components/cartoon/CartoonSkeleton';
import { memeRequestsService } from '../services/memeRequestsService';
import { MemeRequestItem, MemeSuggestion } from '../types/memeRequest';
import { UserProfile, getEffectiveAdminPermissions, memesApi, resolveMediaUrl } from '../services/api';
import { matchesFuzzyText } from '../utils/fuzzySearch';
import {
  blockUsername,
  getModerationState,
  hideDetectiveId,
  subscribeModeration,
} from '../services/moderationStore';

interface MemeDetectiveScreenProps {
  onBackToHome: () => void;
  onTabPress: (tab: TabType) => void;
  currentUser?: UserProfile | null;
  isAdmin?: boolean;
  onOpenDetail?: (request: MemeRequestItem) => void;
  onAddAsMeme?: (
    mediaUrl: string,
    requestId?: string,
    suggestionId?: string,
    pendingMemeId?: string
  ) => void;
}

type FilterTab = 'all' | 'open' | 'solved';

export const MemeDetectiveScreen: React.FC<MemeDetectiveScreenProps> = ({
  onBackToHome,
  onTabPress,
  currentUser,
  isAdmin = false,
  onOpenDetail,
  onAddAsMeme,
}) => {
  const insets = useSafeAreaInsets();
  const [requests, setRequests] = useState<MemeRequestItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [moderationState, setModerationState] = useState(getModerationState());
  const [safetyTargetReq, setSafetyTargetReq] = useState<MemeRequestItem | null>(null);

  useEffect(() => {
    setModerationState(getModerationState());
    return subscribeModeration(() => {
      setModerationState(getModerationState());
    });
  }, []);

  // Detail Modal State
  const [selectedRequest, setSelectedRequest] = useState<MemeRequestItem | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // New Suggestion Form State (inside Detail Modal)
  const [newSugComment, setNewSugComment] = useState('');
  const [newSugMemeUrl, setNewSugMemeUrl] = useState('');
  const [newSugMemeTitle, setNewSugMemeTitle] = useState('');
  const [newSugMediaMeta, setNewSugMediaMeta] = useState<{
    mediaType: 'image' | 'video';
    fileName?: string | null;
    mimeType?: string | null;
  } | null>(null);
  const [isSubmittingSug, setIsSubmittingSug] = useState(false);

  // System Meme Search & Picker State (for picking any meme in the system)
  const [memeSearchModalVisible, setMemeSearchModalVisible] = useState(false);
  const [pickerSearchQuery, setPickerSearchQuery] = useState('');
  const [pickerSelectedTag, setPickerSelectedTag] = useState('Tümü');
  const [systemMemes, setSystemMemes] = useState<any[]>([]);
  const [isLoadingSystemMemes, setIsLoadingSystemMemes] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [showCustomUrlSection, setShowCustomUrlSection] = useState(false);

  // New Request Modal State
  const [newRequestModalVisible, setNewRequestModalVisible] = useState(false);
  const [newReqTitle, setNewReqTitle] = useState('');
  const [newReqDescription, setNewReqDescription] = useState('');
  const [isCreatingRequest, setIsCreatingRequest] = useState(false);

  // Link Input Modal State
  const [linkModalVisible, setLinkModalVisible] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('');
  const [linkTitleInput, setLinkTitleInput] = useState('');
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title?: string } | null>(null);

  const hasLoadedRequestsRef = useRef(false);

  const loadRequests = useCallback(async () => {
    if (!hasLoadedRequestsRef.current) {
      setIsLoading(true);
    }
    try {
      const data = await memeRequestsService.getRequests();
      setRequests(data);
      hasLoadedRequestsRef.current = true;
      // If a request is currently open in detail modal, update it silently without triggering re-fetch
      setSelectedRequest((prev) =>
        prev ? data.find((r) => r.id === prev.id) || prev : null
      );
    } catch (err) {
      console.warn('Failed to load requests:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasLoadedRequestsRef.current) {
      loadRequests();
    }
  }, [loadRequests]);

  useFocusEffect(
    useCallback(() => {
      if (hasLoadedRequestsRef.current) {
        loadRequests();
      }
    }, [loadRequests])
  );

  // Handle phone hardware back button (prevents exiting app, navigates back properly)
  useEffect(() => {
    const handleHardwareBack = () => {
      if (linkModalVisible) {
        setLinkModalVisible(false);
        return true;
      }
      if (memeSearchModalVisible) {
        setMemeSearchModalVisible(false);
        return true;
      }
      if (newRequestModalVisible) {
        setNewRequestModalVisible(false);
        return true;
      }
      if (detailModalVisible) {
        setDetailModalVisible(false);
        return true;
      }
      onBackToHome();
      return true;
    };

    const backSubscription = BackHandler.addEventListener(
      'hardwareBackPress',
      handleHardwareBack
    );

    return () => backSubscription.remove();
  }, [
    linkModalVisible,
    memeSearchModalVisible,
    newRequestModalVisible,
    detailModalVisible,
    onBackToHome,
  ]);

  // Filtered requests list
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (moderationState.hiddenDetectiveIds.includes(r.id)) return false;
      const author = (r.userName || '').replace(/^@+/, '').trim().toLowerCase();
      if (author && moderationState.blockedUsernames.includes(author)) return false;

      // Status filter
      if (activeFilter === 'open' && r.status !== 'OPEN') return false;
      if (activeFilter === 'solved' && r.status !== 'SOLVED') return false;

      // Search query (shared Turkish-aware fuzzy match)
      if (searchQuery.trim().length > 0) {
        return matchesFuzzyText(`${r.title} ${r.description}`, searchQuery);
      }
      return true;
    });
  }, [requests, activeFilter, searchQuery, moderationState]);

  const handleDetectiveSafety = useCallback((req: MemeRequestItem) => {
    setSafetyTargetReq(req);
  }, []);

  // Load system memes from backend
  const loadSystemMemes = useCallback(async () => {
    setIsLoadingSystemMemes(true);
    try {
      const res = await memesApi.getExplore(undefined, 1, 50, 'latest');
      const apiList = Array.isArray(res) ? res : (res as any)?.data || [];
      const mapped = apiList.map((m: any) => ({
        id: m.id,
        title: m.title,
        imageUrl: resolveMediaUrl(m.mediaUrl || m.imageUrl),
        thumbnailUrl: m.thumbnailUrl ? resolveMediaUrl(m.thumbnailUrl) : null,
        mediaType: (m.mediaType || 'image').toLowerCase(),
        tags: Array.isArray(m.tags)
          ? m.tags.map((t: any) => (typeof t === 'string' ? t : t.tag?.name || t.name))
          : [],
        uploaderNickname: m.uploader?.username || m.uploaderNickname || 'kullanıcı',
        rating: m.rating || 0,
      }));
      setSystemMemes(mapped);
    } catch {
      setSystemMemes([]);
    } finally {
      setIsLoadingSystemMemes(false);
    }
  }, []);

  useEffect(() => {
    loadSystemMemes();
  }, [loadSystemMemes]);

  // Real-time filtering in picker
  const pickerFilteredMemes = useMemo(() => {
    let list = systemMemes;
    if (pickerSelectedTag && pickerSelectedTag !== 'Tümü') {
      list = list.filter((m) =>
        m.tags?.some((t: string) => t.toLowerCase() === pickerSelectedTag.toLowerCase())
      );
    }
    if (pickerSearchQuery.trim().length > 0) {
      const q = pickerSearchQuery.toLowerCase().trim();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.tags?.some((t: string) => t.toLowerCase().includes(q)) ||
          (m.uploaderNickname && m.uploaderNickname.toLowerCase().includes(q))
      );
    }
    return list;
  }, [systemMemes, pickerSelectedTag, pickerSearchQuery]);

  const handleSelectMemeFromSearch = (meme: { title: string; imageUrl: string }) => {
    setNewSugMemeUrl(meme.imageUrl);
    setNewSugMemeTitle(meme.title);
    setNewSugMediaMeta(null);
    setMemeSearchModalVisible(false);
  };

  // Handle image/media pick from device gallery
  const handlePickFromDevice = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('İzin Gerekli 📱', 'Galeriye erişebilmek için lütfen izin verin.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        quality: 0.9,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const isVideo =
          asset.type === 'video' ||
          Boolean(asset.mimeType?.startsWith('video/')) ||
          /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(asset.uri);

        if (isVideo) {
          const durationSec =
            asset.duration != null
              ? asset.duration > 1000
                ? asset.duration / 1000
                : asset.duration
              : 0;
          if (durationSec > 60) {
            Alert.alert('Süre Sınırı', 'Video süresi en fazla 60 saniye olabilir.');
            return;
          }
          if (asset.fileSize && asset.fileSize > 25 * 1024 * 1024) {
            Alert.alert('Boyut Sınırı', 'Video boyutu en fazla 25 MB olabilir.');
            return;
          }
        }

        setNewSugMemeUrl(asset.uri);
        setNewSugMemeTitle(''); // Title is optional, no default .jpg filename
        setNewSugMediaMeta({
          mediaType: isVideo ? 'video' : 'image',
          fileName: asset.fileName,
          mimeType: asset.mimeType,
        });
      }
    } catch {
      Alert.alert('Hata', 'Medya seçilirken bir problem oluştu.');
    }
  };

  // Handle applying external image/video link
  const handleApplyLink = () => {
    const trimmed = linkUrlInput.trim();
    if (!trimmed) {
      Alert.alert('Link Gerekli 🔗', 'Lütfen geçerli bir görsel veya video linki girin.');
      return;
    }
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      Alert.alert('Geçersiz Link', 'Lütfen http:// veya https:// ile başlayan geçerli bir link girin.');
      return;
    }
    setNewSugMemeUrl(trimmed);
    setNewSugMemeTitle(linkTitleInput.trim()); // Optional title
    setNewSugMediaMeta(null);
    setLinkModalVisible(false);
    setLinkUrlInput('');
    setLinkTitleInput('');
  };

  // Open detail modal for a specific request
  const handleOpenDetail = (req: MemeRequestItem) => {
    if (onOpenDetail) {
      onOpenDetail(req);
      return;
    }
    setSelectedRequest(req);
    setNewSugComment('');
    setNewSugMemeUrl('');
    setNewSugMemeTitle('');
    setNewSugMediaMeta(null);
    setDetailModalVisible(true);
  };

  // Check if current user is the original creator of the selected request (NOT moderator)
  const isOwnerOfSelected = useMemo(() => {
    if (!selectedRequest || !currentUser) return false;
    return (
      selectedRequest.userId === currentUser.id ||
      Boolean(currentUser.username && selectedRequest.userName.toLowerCase() === currentUser.username.toLowerCase())
    );
  }, [selectedRequest, currentUser]);

  // Handle Mark as Correct (ONLY original poster can mark as correct)
  const handleMarkAsCorrect = async (suggestion: MemeSuggestion) => {
    if (!selectedRequest) return;
    if (!isOwnerOfSelected) {
      Alert.alert('Yetki Yok 🔒', 'Doğru meme yalnızca talebi açan kullanıcı tarafından seçilebilir.');
      return;
    }
    try {
      const updated = await memeRequestsService.markAsCorrect(selectedRequest.id, suggestion.id);
      setSelectedRequest({ ...updated });
      await loadRequests();
      Alert.alert(
        'Harika! Doğru Meme Seçildi 🏆',
        `"${suggestion.memeTitle || 'Önerilen meme'}" doğru yanıt olarak işaretlendi ve en üste sabitlendi.`
      );
    } catch {
      Alert.alert('Hata', 'Doğru meme işaretlenirken bir sorun oluştu.');
    }
  };

  // Handle Unmark Correct (ONLY original poster can unmark; moderators cannot remove it)
  const handleUnmarkCorrect = async () => {
    if (!selectedRequest) return;
    if (!isOwnerOfSelected) {
      Alert.alert('Yetki Yok 🔒', 'Onaylanan meme moderatör veya diğer kullanıcılar tarafından kaldırılamaz.');
      return;
    }
    try {
      const updated = await memeRequestsService.unmarkCorrect(selectedRequest.id);
      setSelectedRequest({ ...updated });
      await loadRequests();
      Alert.alert('İşaret Kaldırıldı', 'Gönderi yeniden çözüm bekleyenler arasına alındı.');
    } catch {
      Alert.alert('Hata', 'İşlem gerçekleştirilemedi.');
    }
  };

  const [isDeletingRequest, setIsDeletingRequest] = useState(false);

  const performDeleteRequest = async (requestId: string) => {
    setIsDeletingRequest(true);
    try {
      await memeRequestsService.deleteRequest(requestId);
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
      setDetailModalVisible(false);
      setSelectedRequest(null);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert('Dedektif gönderisi silindi.');
      } else {
        Alert.alert('Silindi', 'Dedektif gönderisi silindi.');
      }
    } catch (err: any) {
      Alert.alert('Hata', err?.message || 'Gönderi silinemedi.');
    } finally {
      setIsDeletingRequest(false);
    }
  };

  const handleDeleteRequest = () => {
    if (!selectedRequest || !isOwnerOfSelected || isDeletingRequest) return;
    const targetId = selectedRequest.id;
    const confirmMsg =
      'Bu dedektif gönderisi kalıcı olarak silinsin mi? (Bu gönderi üzerinden sisteme eklenen memeler silinmez.)';
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (window.confirm(confirmMsg)) {
        performDeleteRequest(targetId);
      }
      return;
    }
    Alert.alert('Gönderiyi Sil', confirmMsg, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => performDeleteRequest(targetId),
      },
    ]);
  };

  // Handle Upvote
  const handleToggleUpvote = async (suggestionId: string) => {
    if (!selectedRequest) return;
    try {
      await memeRequestsService.toggleUpvote(selectedRequest.id, suggestionId);
      const data = await memeRequestsService.getRequests();
      setRequests(data);
      const refreshed = data.find((r) => r.id === selectedRequest.id);
      if (refreshed) setSelectedRequest({ ...refreshed });
    } catch (err) {
      console.warn('Upvote failed:', err);
    }
  };

  // Handle Submit Suggestion
  const handleSubmitSuggestion = async () => {
    if (!selectedRequest) return;
    if (!newSugMemeUrl.trim()) {
      Alert.alert('Görsel Eksik 🖼️', 'Lütfen önermek istediğiniz meme görselini veya linkini girin.');
      return;
    }

    setIsSubmittingSug(true);
    try {
      await memeRequestsService.addSuggestion(selectedRequest.id, {
        userId: currentUser?.id || 'guest-user',
        userName: currentUser?.fullName || currentUser?.username || 'Meme Dedektifi',
        userAvatar: currentUser?.avatarEmoji || '💡',
        memeUrl: newSugMemeUrl.trim(),
        memeTitle: newSugMemeTitle.trim() || undefined,
        comment: newSugComment.trim() || undefined,
        mediaType: newSugMediaMeta?.mediaType,
        fileName: newSugMediaMeta?.fileName,
        mimeType: newSugMediaMeta?.mimeType,
      });

      setNewSugComment('');
      setNewSugMemeUrl('');
      setNewSugMemeTitle('');
      setNewSugMediaMeta(null);

      const data = await memeRequestsService.getRequests();
      setRequests(data);
      const refreshed = data.find((r) => r.id === selectedRequest.id);
      if (refreshed) setSelectedRequest({ ...refreshed });

      Alert.alert('Önerin Gönderildi! 🎉', 'Meme önerin yorumlara eklendi. Gönderi sahibi bunu doğru meme olarak işaretleyebilir.');
    } catch {
      Alert.alert('Hata', 'Öneri eklenirken bir problem oluştu.');
    } finally {
      setIsSubmittingSug(false);
    }
  };

  // Handle Create New Request
  const handleCreateRequest = async () => {
    if (!newReqTitle.trim()) {
      Alert.alert('Başlık Gerekli ✍️', 'Lütfen aradığınız meme için kısa bir başlık girin.');
      return;
    }
    if (!newReqDescription.trim()) {
      Alert.alert('Tasvir Gerekli 📜', 'Lütfen hatırladığınız sahneyi, kişileri veya diyaloğu tarif edin.');
      return;
    }

    setIsCreatingRequest(true);
    try {
      const created = await memeRequestsService.createRequest({
        title: newReqTitle.trim(),
        description: newReqDescription.trim(),
        userId: currentUser?.id || 'user-guest',
        userName: currentUser?.fullName || currentUser?.username || 'kullanici',
        userAvatar: currentUser?.avatarEmoji || '🐹',
      });

      setNewReqTitle('');
      setNewReqDescription('');
      setNewRequestModalVisible(false);

      await loadRequests();
      handleOpenDetail(created);
      Alert.alert('Talebin Yayınlandı! 🕵️‍♂️', 'Topluluk üyeleri aklındaki meme için önerilerde bulunacak.');
    } catch {
      Alert.alert('Hata', 'İstek oluşturulamadı.');
    } finally {
      setIsCreatingRequest(false);
    }
  };

  const canApproveUploads = isAdmin && getEffectiveAdminPermissions(currentUser).manageUploads;

  // Pinned Suggestion (if request is solved)
  const pinnedSuggestion = useMemo(() => {
    if (!selectedRequest || selectedRequest.status !== 'SOLVED' || !selectedRequest.correctSuggestionId) {
      return null;
    }
    return selectedRequest.suggestions.find((s) => s.id === selectedRequest.correctSuggestionId) || null;
  }, [selectedRequest]);

  // Other Suggestions (excluding the pinned one)
  const otherSuggestions = useMemo(() => {
    if (!selectedRequest) return [];
    if (!pinnedSuggestion) return selectedRequest.suggestions;
    return selectedRequest.suggestions.filter((s) => s.id !== pinnedSuggestion.id);
  }, [selectedRequest, pinnedSuggestion]);

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 20) }]}>
        <View style={styles.headerLeft}>
          <Pressable onPress={onBackToHome} style={styles.backBtn}>
            <CartoonCornerGloss size="sm" top={2.5} left={3} />
            <ArrowLeft size={22} color="#000000" strokeWidth={3} />
          </Pressable>
          <View style={styles.headerTextWrap}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.headerEmoji}>🕵️‍♂️</Text>
              <Text style={styles.headerTitle} numberOfLines={1}>Meme Dedektifi</Text>
            </View>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              Aradığın meme'i anlat, topluluk bulsun!
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => setNewRequestModalVisible(true)}
          style={styles.newRequestBtn}
        >
          <CartoonCornerGloss size="xs" top={2} left={2} />
          <Plus size={15} color="#000000" strokeWidth={3.2} />
          <Text style={styles.newRequestBtnText}>Tarif Et</Text>
        </Pressable>
      </View>

      {/* Main Scroll Content */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Search Bar */}
        <View style={styles.searchBarBox}>
          <Search size={18} color="#000000" strokeWidth={2.5} style={styles.searchIcon} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Aklındaki sahne, kelime veya etiket ara..."
            placeholderTextColor="#64748B"
            style={styles.searchInput}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
              <X size={16} color="#000000" strokeWidth={2.5} />
            </Pressable>
          )}
        </View>

        {/* Filter Pills */}
        <View style={styles.filterPillsRow}>
          <Pressable
            onPress={() => setActiveFilter('all')}
            style={[
              styles.filterPill,
              activeFilter === 'all' && styles.filterPillActive,
            ]}
          >
            <Text
              style={[
                styles.filterPillText,
                activeFilter === 'all' && styles.filterPillTextActive,
              ]}
            >
              Tümü ({requests.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveFilter('open')}
            style={[
              styles.filterPill,
              activeFilter === 'open' && styles.filterPillActiveYellow,
            ]}
          >
            <Text
              style={[
                styles.filterPillText,
                activeFilter === 'open' && styles.filterPillTextActive,
              ]}
            >
              ⏳ Aranıyor ({requests.filter((r) => r.status === 'OPEN').length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveFilter('solved')}
            style={[
              styles.filterPill,
              activeFilter === 'solved' && styles.filterPillActiveGreen,
            ]}
          >
            <Text
              style={[
                styles.filterPillText,
                activeFilter === 'solved' && styles.filterPillTextActive,
              ]}
            >
              ✅ Çözüldü ({requests.filter((r) => r.status === 'SOLVED').length})
            </Text>
          </Pressable>
        </View>

        {/* Info Banner */}
        <View style={styles.heroBanner}>
          <CartoonCornerGloss size="sm" top={4} left={6} />
          <View style={styles.heroBannerIconBox}>
            <Text style={{ fontSize: 28 }}>💡</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroBannerTitle}>Nasıl Çalışır?</Text>
            <Text style={styles.heroBannerText}>
              Aklındaki sahneyi tarif et. Topluluk üyeleri yoruma meme bıraksın. Doğru meme'i bulduğunda işaretle, en üste sabitlensin!
            </Text>
          </View>
        </View>

        {/* List of Requests */}
        {isLoading ? (
          <DetectiveSkeletonList count={3} />
        ) : filteredRequests.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 44, marginBottom: 8 }}>🔍</Text>
            <Text style={styles.emptyTitle}>Eşleşen İstek Bulunamadı</Text>
            <Text style={styles.emptyDesc}>
              Aramanıza uygun bir meme tasviri bulunamadı. Yeni bir istek açarak ilk soruyu siz sorabilirsiniz!
            </Text>
            <CartoonButton
              label="Yeni İstek Aç ✍️"
              bgColor={CARTOON_COLORS.yellow}
              onPress={() => setNewRequestModalVisible(true)}
              style={styles.emptyActionBtn}
              faceStyle={styles.emptyActionBtnFace}
            />
          </View>
        ) : (
          filteredRequests.map((req) => (
            <DetectiveRequestCard
              key={req.id}
              request={req}
              onPress={handleOpenDetail}
              onPressSafety={handleDetectiveSafety}
            />
          ))
        )}
      </ScrollView>

      {/* Bottom Nav Bar - only show on main detective screen, hide in solution room to prevent collision */}
      {!detailModalVisible && (
        <BottomNavBar activeTab="detective" onTabPress={onTabPress} isAdmin={isAdmin} />
      )}

      {/* DETAIL VIEW (Single Request + Pinned Meme + Suggestions) */}
      {detailModalVisible && selectedRequest && (
        <DetectiveDetailOverlay
          request={selectedRequest}
          pinnedSuggestion={pinnedSuggestion}
          otherSuggestions={otherSuggestions}
          isOwnerOfSelected={isOwnerOfSelected}
          isAdmin={isAdmin}
          insetTop={insets.top}
          insetBottom={insets.bottom}
          newSugComment={newSugComment}
          onChangeNewSugComment={setNewSugComment}
          newSugMemeUrl={newSugMemeUrl}
          newSugMemeTitle={newSugMemeTitle}
          onChangeNewSugMemeTitle={setNewSugMemeTitle}
          newSugMediaType={newSugMediaMeta?.mediaType}
          onClearSelectedMeme={() => {
            setNewSugMemeUrl('');
            setNewSugMemeTitle('');
            setNewSugMediaMeta(null);
          }}
          isSubmittingSug={isSubmittingSug}
          onClose={() => setDetailModalVisible(false)}
          onUnmarkCorrect={handleUnmarkCorrect}
          onMarkAsCorrect={handleMarkAsCorrect}
          onToggleUpvote={handleToggleUpvote}
          onOpenLightbox={setLightboxImage}
          onAddAsMeme={
            onAddAsMeme
              ? (mediaUrl, requestId, suggestionId, pendingMemeId) => {
                  setDetailModalVisible(false);
                  onAddAsMeme(mediaUrl, requestId, suggestionId, pendingMemeId);
                }
              : undefined
          }
          canAdminAddToSystem={canApproveUploads}
          onDeleteRequest={isOwnerOfSelected ? handleDeleteRequest : undefined}
          isDeletingRequest={isDeletingRequest}
          onPickFromDevice={handlePickFromDevice}
          onOpenLinkModal={() => setLinkModalVisible(true)}
          onOpenSystemMemePicker={() => setMemeSearchModalVisible(true)}
          onSubmitSuggestion={handleSubmitSuggestion}
        />
      )}

      {/* LINK INPUT MODAL */}
      <MemeSafetyMenu
        visible={Boolean(safetyTargetReq)}
        title={safetyTargetReq?.title}
        uploaderUsername={safetyTargetReq?.userName}
        useNativeModal={true}
        onClose={() => setSafetyTargetReq(null)}
        onReport={() => {
          if (!safetyTargetReq) return;
          hideDetectiveId(safetyTargetReq.id, safetyTargetReq.title);
          const msg =
            'İçerik akışınızdan kaldırıldı ve 24 saat içinde incelenmek üzere bildirildi. 🛡️';
          if (Platform.OS === 'web' && typeof window !== 'undefined') {
            window.alert(msg);
          } else {
            Alert.alert('Bildirildi 🛡️', msg);
          }
        }}
        onHide={() => {
          if (!safetyTargetReq) return;
          hideDetectiveId(safetyTargetReq.id, safetyTargetReq.title);
        }}
        onBlockUser={() => {
          if (!safetyTargetReq?.userName) return;
          blockUsername(safetyTargetReq.userName, true);
        }}
      />
      <DetectiveLinkModal
        visible={linkModalVisible}
        urlInput={linkUrlInput}
        onChangeUrlInput={setLinkUrlInput}
        titleInput={linkTitleInput}
        onChangeTitleInput={setLinkTitleInput}
        onClose={() => setLinkModalVisible(false)}
        onApply={handleApplyLink}
      />

      {/* NEW REQUEST MODAL */}
      <DetectiveNewRequestModal
        visible={newRequestModalVisible}
        title={newReqTitle}
        onChangeTitle={setNewReqTitle}
        description={newReqDescription}
        onChangeDescription={setNewReqDescription}
        isCreating={isCreatingRequest}
        onClose={() => setNewRequestModalVisible(false)}
        onSubmit={handleCreateRequest}
      />

      {/* FULL SYSTEM MEME SEARCH & PICKER MODAL */}
      <DetectiveSystemMemePickerModal
        visible={memeSearchModalVisible}
        insetTop={insets.top}
        systemMemesCount={systemMemes.length}
        filteredMemes={pickerFilteredMemes}
        isLoading={isLoadingSystemMemes}
        searchQuery={pickerSearchQuery}
        onChangeSearchQuery={setPickerSearchQuery}
        selectedTag={pickerSelectedTag}
        onSelectTag={setPickerSelectedTag}
        showCustomUrlSection={showCustomUrlSection}
        onToggleCustomUrlSection={() => setShowCustomUrlSection(!showCustomUrlSection)}
        customUrlInput={customUrlInput}
        onChangeCustomUrlInput={setCustomUrlInput}
        onSelectMeme={handleSelectMemeFromSearch}
        onClose={() => setMemeSearchModalVisible(false)}
      />

      <ImageLightboxModal
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderBottomWidth: 3,
    borderBottomColor: '#000000',
    paddingHorizontal: 12,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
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
  headerTextWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerEmoji: {
    fontSize: 18,
  },
  headerTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
    flexShrink: 1,
  },
  headerSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#334155',
    marginTop: 1,
  },
  newRequestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 2.2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 6,
    flexShrink: 0,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  newRequestBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 120,
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    paddingHorizontal: 12,
    height: 48,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#000000',
  },
  clearSearchBtn: {
    padding: 6,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CBD5E1',
  },
  filterPillActive: {
    backgroundColor: CARTOON_COLORS.cyan,
    borderColor: '#000000',
  },
  filterPillActiveYellow: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderColor: '#000000',
  },
  filterPillActiveGreen: {
    backgroundColor: CARTOON_COLORS.green,
    borderColor: '#000000',
  },
  filterPillText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#475569',
  },
  filterPillTextActive: {
    color: '#000000',
    ...CARTOON_FONTS.extraBold,
  },
  heroBanner: {
    flexDirection: 'row',
    backgroundColor: '#FEF9C3',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 12,
    gap: 12,
    alignItems: 'center',
    marginBottom: 16,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  heroBannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBannerTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
    marginBottom: 2,
  },
  heroBannerText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#475569',
    lineHeight: 16,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#64748B',
    marginTop: 10,
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  emptyActionBtn: {
    marginTop: 14,
    width: '100%',
    maxWidth: 420,
  },
  emptyActionBtnFace: {
    width: '100%',
  },
  emptyTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
    marginBottom: 6,
  },
  emptyDesc: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
});
