import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
  Modal,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Share,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Image as ExpoImage } from 'expo-image';
import {
  ArrowLeft,
  Search,
  Plus,
  X,
  Check,
  CheckCircle2,
  ThumbsUp,
  MessageSquare,
  Award,
  Share2,
  Image as ImageIcon,
  Send,
  Link2,
  Maximize2,
} from 'lucide-react-native';
import { ImageLightboxModal } from '../components/ImageLightboxModal';
import {
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import { memeRequestsService } from '../services/memeRequestsService';
import { MemeRequestItem, MemeSuggestion } from '../types/memeRequest';
import { UserProfile, memesApi, resolveMediaUrl } from '../services/api';

const SYSTEM_MEME_TAGS = ['Tümü', 'hamster', 'yazılımcı', 'kedi', 'doge', 'sınav', 'pazartesi', 'cuma', 'ofis', 'komik'];
interface MemeDetectiveScreenProps {
  onBackToHome: () => void;
  onTabPress: (tab: TabType) => void;
  currentUser?: UserProfile | null;
  isAdmin?: boolean;
  onOpenDetail?: (request: MemeRequestItem) => void;
  onAddAsMeme?: (mediaUrl: string) => void;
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

  // Detail Modal State
  const [selectedRequest, setSelectedRequest] = useState<MemeRequestItem | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // New Suggestion Form State (inside Detail Modal)
  const [newSugComment, setNewSugComment] = useState('');
  const [newSugMemeUrl, setNewSugMemeUrl] = useState('');
  const [newSugMemeTitle, setNewSugMemeTitle] = useState('');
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
  const [newReqTags, setNewReqTags] = useState('');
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
      // Status filter
      if (activeFilter === 'open' && r.status !== 'OPEN') return false;
      if (activeFilter === 'solved' && r.status !== 'SOLVED') return false;

      // Search query
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = r.title.toLowerCase().includes(q);
        const matchesDesc = r.description.toLowerCase().includes(q);
        const matchesTags = r.tags.some((t) => t.toLowerCase().includes(q));
        return matchesTitle || matchesDesc || matchesTags;
      }
      return true;
    });
  }, [requests, activeFilter, searchQuery]);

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
        setNewSugMemeUrl(asset.uri);
        setNewSugMemeTitle(''); // Title is optional, no default .jpg filename
      }
    } catch {
      Alert.alert('Hata', 'Görsel seçilirken bir problem oluştu.');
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
      });

      setNewSugComment('');
      setNewSugMemeUrl('');
      setNewSugMemeTitle('');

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
      const parsedTags = newReqTags
        .split(/[ ,#]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      const created = await memeRequestsService.createRequest({
        title: newReqTitle.trim(),
        description: newReqDescription.trim(),
        tags: parsedTags.length > 0 ? parsedTags : ['aranıyor', 'kayıpmeme'],
        userId: currentUser?.id || 'user-enes',
        userName: currentUser?.fullName || currentUser?.username || 'enes',
        userAvatar: currentUser?.avatarEmoji || '🐹',
      });

      setNewReqTitle('');
      setNewReqDescription('');
      setNewReqTags('');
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
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#000000" />
            <Text style={styles.loadingText}>Kayıp memeler aranıyor...</Text>
          </View>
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
          filteredRequests.map((req) => {
            const isSolved = req.status === 'SOLVED';
            const correctSug = req.suggestions.find((s) => s.id === req.correctSuggestionId);

            return (
              <Pressable
                key={req.id}
                onPress={() => handleOpenDetail(req)}
                style={styles.requestCard}
              >
                {/* 3D Black Shadow */}
                <View style={styles.requestCardShadow} />

                {/* Card Inner */}
                <View style={styles.requestCardInner}>
                  <CartoonCornerGloss size="sm" top={4} left={6} />

                  {/* Author & Status Row */}
                  <View style={styles.reqHeaderRow}>
                    <View style={styles.reqUserRow}>
                      <View style={styles.avatarBubble}>
                        <Text style={{ fontSize: 20 }}>{req.userAvatar || '🐱'}</Text>
                      </View>
                      <View>
                        <Text style={styles.reqUserName}>{req.userName}</Text>
                        <Text style={styles.reqTime}>{req.createdAt}</Text>
                      </View>
                    </View>

                    {isSolved ? (
                      <View style={styles.statusBadgeSolved}>
                        <Check size={12} color="#000000" strokeWidth={3.5} />
                        <Text style={styles.statusBadgeTextSolved}>ÇÖZÜLDÜ</Text>
                      </View>
                    ) : (
                      <View style={styles.statusBadgeOpen}>
                        <Text style={styles.statusBadgeTextOpen}>⏳ ARANIYOR</Text>
                      </View>
                    )}
                  </View>

                  {/* Title */}
                  <Text style={styles.reqTitle}>{req.title}</Text>

                  {/* Description */}
                  <Text style={styles.reqDescription} numberOfLines={3}>
                    {req.description}
                  </Text>

                  {/* Tags */}
                  <View style={styles.reqTagsRow}>
                    {req.tags.slice(0, 4).map((tag, idx) => (
                      <View key={idx} style={styles.reqTagBadge}>
                        <Text style={styles.reqTagText}>#{tag}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Solved Thumbnail Strip if Solved */}
                  {isSolved && correctSug && (
                    <View style={styles.solvedPreviewStrip}>
                      <Image
                        source={{ uri: correctSug.memeUrl }}
                        style={styles.solvedPreviewThumb}
                        resizeMode="cover"
                      />
                      <View style={{ flex: 1, paddingLeft: 10 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Award size={13} color="#EAB308" strokeWidth={3} />
                          <Text style={styles.solvedPreviewLabel}>Doğru Meme Bulundu!</Text>
                        </View>
                        <Text style={styles.solvedPreviewTitle} numberOfLines={1}>
                          {correctSug.memeTitle || 'Onaylanan Çözüm'}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Bottom Footer Info */}
                  <View style={styles.reqFooterRow}>
                    <View style={styles.reqStatsBox}>
                      <MessageSquare size={16} color="#000000" strokeWidth={2.5} />
                      <Text style={styles.reqStatsText}>
                        {req.suggestions.length} Öneri / Yanıt
                      </Text>
                    </View>

                    <View style={styles.reqActionBtn}>
                      <Text style={styles.reqActionBtnText}>
                        {isSolved ? 'Detayları Gör 🔍' : 'Meme Öner / Cevapla 💬'}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {/* Bottom Nav Bar - only show on main detective screen, hide in solution room to prevent collision */}
      {!detailModalVisible && (
        <BottomNavBar activeTab="detective" onTabPress={onTabPress} isAdmin={isAdmin} />
      )}

      {/* ======================================================== */}
      {/* DETAIL VIEW (Single Request + Pinned Meme + Suggestions) */}
      {/* ======================================================== */}
      {detailModalVisible && selectedRequest && (
        <View style={styles.detailScreenOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalContainer}
          >
                {/* Modal Header */}
                <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top + 8, 20) }]}>
                  <Pressable
                    onPress={() => setDetailModalVisible(false)}
                    style={styles.backBtn}
                  >
                    <CartoonCornerGloss size="sm" top={2.5} left={3} />
                    <ArrowLeft size={22} color="#000000" strokeWidth={3} />
                  </Pressable>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={styles.modalHeaderTitle} numberOfLines={1}>
                    Meme Dedektifi
                  </Text>
                  <Text style={styles.modalHeaderSubtitle}>Topluluk Çözüm Odası</Text>
                </View>
                <Pressable
                  onPress={() => {
                    Share.share({
                      message: `Meme'ini Bul'da bu kayıp meme aranıyor: "${selectedRequest.title}" - Biliyorsan sen de öneride bulun!`,
                    });
                  }}
                  style={styles.modalShareBtn}
                >
                  <Share2 size={19} color="#000000" strokeWidth={2.5} />
                </Pressable>
              </View>

              {/* Modal Body Scroll */}
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.modalScrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
              {/* Original Request Card */}
              <View style={styles.detailOriginalCard}>
                <View style={styles.detailOriginalCardShadow} />
                <View style={styles.detailOriginalCardInner}>
                  <CartoonCornerGloss size="md" top={4} left={6} />

                  <View style={styles.reqHeaderRow}>
                    <View style={styles.reqUserRow}>
                      <View style={styles.avatarBubble}>
                        <Text style={{ fontSize: 22 }}>{selectedRequest.userAvatar || '🐹'}</Text>
                      </View>
                      <View>
                        <Text style={styles.reqUserName}>{selectedRequest.userName}</Text>
                        <Text style={styles.reqTime}>Talebi açtı • {selectedRequest.createdAt}</Text>
                      </View>
                    </View>

                    {selectedRequest.status === 'SOLVED' ? (
                      <View style={styles.statusBadgeSolved}>
                        <Check size={12} color="#000000" strokeWidth={3.5} />
                        <Text style={styles.statusBadgeTextSolved}>ÇÖZÜLDÜ</Text>
                      </View>
                    ) : (
                      <View style={styles.statusBadgeOpen}>
                        <Text style={styles.statusBadgeTextOpen}>⏳ ARANIYOR</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.detailTitle}>{selectedRequest.title}</Text>
                  <Text style={styles.detailDescription}>{selectedRequest.description}</Text>

                  {/* Tags */}
                  <View style={styles.reqTagsRow}>
                    {selectedRequest.tags.map((tag, idx) => (
                      <View key={idx} style={styles.reqTagBadge}>
                        <Text style={styles.reqTagText}>#{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              {/* ======================================================== */}
              {/* PINNED SECTION: DOĞRU MEME (IF MARKED AS CORRECT) */}
              {/* ======================================================== */}
              {pinnedSuggestion && (
                <View style={styles.pinnedSectionWrapper}>
                  {/* Golden Cartoon Shadow */}
                  <View style={styles.pinnedCardShadow} />

                  <View style={styles.pinnedCardInner}>
                    <CartoonCornerGloss size="lg" top={4} left={6} />

                    {/* Pinned Crown Header */}
                    <View style={styles.pinnedHeaderBar}>
                      <View style={styles.pinnedHeaderBadge}>
                        <Award size={16} color="#000000" strokeWidth={3} />
                        <Text style={styles.pinnedHeaderBadgeText}>DOĞRU MEME (ONAYLANDI)</Text>
                      </View>

                      {isOwnerOfSelected && (
                        <Pressable onPress={handleUnmarkCorrect} style={styles.unmarkBtn}>
                          <X size={12} color="#DC2626" strokeWidth={3} />
                          <Text style={styles.unmarkBtnText}>İşareti Kaldır</Text>
                        </Pressable>
                      )}
                    </View>

                    {/* Pinned Meme Image */}
                    <Pressable
                      style={styles.pinnedImageWrapper}
                      onPress={() =>
                        setLightboxImage({
                          url: pinnedSuggestion.memeUrl,
                          title: pinnedSuggestion.memeTitle || 'Aranan Doğru Meme',
                        })
                      }
                    >
                      <ExpoImage
                        source={{ uri: pinnedSuggestion.memeUrl }}
                        style={styles.pinnedMemeImage}
                        contentFit="contain"
                        cachePolicy="memory-disk"
                      />
                      <View style={styles.expandHintIcon} pointerEvents="none">
                        <Maximize2 size={14} color="#FFFFFF" strokeWidth={2.8} />
                      </View>
                    </Pressable>

                    {/* Pinned Info Row */}
                    <View style={styles.pinnedInfoRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pinnedMemeTitle}>
                          {pinnedSuggestion.memeTitle || 'Aranan Doğru Meme'}
                        </Text>
                        {pinnedSuggestion.comment ? (
                          <Text style={styles.pinnedCommentText}>
                            "{pinnedSuggestion.comment}"
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    {/* Suggester Attribution */}
                    <View style={styles.pinnedSuggesterFooter}>
                      <View style={styles.suggesterMiniRow}>
                        <Text style={{ fontSize: 16 }}>{pinnedSuggestion.userAvatar || '💡'}</Text>
                        <Text style={styles.suggesterMiniName}>
                          {pinnedSuggestion.userName} buldu!
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => handleToggleUpvote(pinnedSuggestion.id)}
                        style={[
                          styles.upvoteBtn,
                          pinnedSuggestion.hasUpvoted && styles.upvoteBtnActive,
                        ]}
                      >
                        <ThumbsUp
                          size={13}
                          color={pinnedSuggestion.hasUpvoted ? '#000000' : '#475569'}
                          strokeWidth={2.8}
                        />
                        <Text style={styles.upvoteBtnText}>{pinnedSuggestion.upvotes}</Text>
                      </Pressable>
                    </View>

                    {!isAdmin && onAddAsMeme && pinnedSuggestion.memeUrl ? (
                      <CartoonButton
                        label="Meme Olarak Ekle"
                        onPress={() => {
                          setDetailModalVisible(false);
                          onAddAsMeme(pinnedSuggestion.memeUrl);
                        }}
                        bgColor={CARTOON_COLORS.yellow}
                        icon={<Plus size={16} color="#000000" strokeWidth={3} />}
                        borderRadius={14}
                        shadowSize={2.5}
                        style={styles.addAsMemeBtn}
                        faceStyle={styles.addAsMemeBtnFace}
                      />
                    ) : null}
                  </View>
                </View>
              )}

              {/* ======================================================== */}
              {/* OTHER SUGGESTIONS / ALL COMMUNITY REPLIES */}
              {/* ======================================================== */}
              <View style={styles.suggestionsHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MessageSquare size={18} color="#000000" strokeWidth={2.6} />
                  <Text style={styles.suggestionsHeaderTitle}>
                    {pinnedSuggestion ? 'Diğer Topluluk Önerileri' : 'Topluluk Önerileri'} (
                    {otherSuggestions.length})
                  </Text>
                </View>
                {selectedRequest.status === 'OPEN' && isOwnerOfSelected && (
                  <Text style={styles.ownerHintText}>
                    💡 Doğru meme'i bulduğunda "Doğru Meme Olarak Seç"e tıkla!
                  </Text>
                )}
              </View>

              {otherSuggestions.length === 0 ? (
                <View style={styles.noSuggestionsBox}>
                  <Text style={{ fontSize: 32, marginBottom: 6 }}>🤔</Text>
                  <Text style={styles.noSuggestionsTitle}>
                    {pinnedSuggestion
                      ? 'Başka bir öneri bulunmuyor.'
                      : 'Henüz bu istek için öneri yapılmamış.'}
                  </Text>
                  <Text style={styles.noSuggestionsDesc}>
                    Bu sahneyi hatırlıyorsan aşağıdaki alandan meme'i hemen bırak!
                  </Text>
                </View>
              ) : (
                otherSuggestions.map((sug) => {
                  return (
                    <View key={sug.id} style={styles.sugCard}>
                      <View style={styles.sugCardShadow} />
                      <View style={styles.sugCardInner}>
                        {/* Suggester info */}
                        <View style={styles.sugUserRow}>
                          <View style={styles.sugAvatarBubble}>
                            <Text style={{ fontSize: 18 }}>{sug.userAvatar || '😎'}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={styles.sugUserName}>{sug.userName}</Text>
                              {sug.userBadge && (
                                <View style={styles.sugBadgeBox}>
                                  <Text style={styles.sugBadgeText}>{sug.userBadge}</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.sugTime}>{sug.createdAt}</Text>
                          </View>

                          {/* Upvote Button */}
                          <Pressable
                            onPress={() => handleToggleUpvote(sug.id)}
                            style={[
                              styles.upvoteBtn,
                              sug.hasUpvoted && styles.upvoteBtnActive,
                            ]}
                          >
                            <ThumbsUp
                              size={13}
                              color={sug.hasUpvoted ? '#000000' : '#475569'}
                              strokeWidth={2.8}
                            />
                            <Text style={styles.upvoteBtnText}>{sug.upvotes}</Text>
                          </Pressable>
                        </View>

                        {/* Meme Image */}
                        {sug.memeUrl ? (
                          <Pressable
                            style={styles.sugImageWrapper}
                            onPress={() =>
                              setLightboxImage({
                                url: sug.memeUrl,
                                title: sug.memeTitle || 'Önerilen Meme',
                              })
                            }
                          >
                            <ExpoImage
                              source={{ uri: sug.memeUrl }}
                              style={styles.sugMemeImage}
                              contentFit="contain"
                              cachePolicy="memory-disk"
                            />
                            <View style={styles.expandHintIcon} pointerEvents="none">
                              <Maximize2 size={14} color="#FFFFFF" strokeWidth={2.8} />
                            </View>
                          </Pressable>
                        ) : null}

                        {/* Title & Comment */}
                        {sug.memeTitle && (
                          <Text style={styles.sugMemeTitle}>{sug.memeTitle}</Text>
                        )}
                        {sug.comment && (
                          <Text style={styles.sugCommentText}>{sug.comment}</Text>
                        )}

                        {/* MARK AS CORRECT BUTTON (ONLY FOR POST OWNER OR ADMIN) */}
                        {isOwnerOfSelected && (
                          <View style={styles.markAsCorrectBar}>
                            <Pressable
                              onPress={() => handleMarkAsCorrect(sug)}
                              style={styles.markCorrectBtn}
                            >
                              <CartoonCornerGloss size="sm" top={2} left={3} />
                              <CheckCircle2 size={16} color="#000000" strokeWidth={3} />
                              <Text style={styles.markCorrectBtnText}>
                                Doğru Meme Olarak Seç ✅
                              </Text>
                            </Pressable>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })
              )}

            </ScrollView>

            {/* ======================================================== */}
            {/* BOTTOM SUGGESTION INPUT BAR (Integrated with System Search) */}
            {/* ======================================================== */}
            <View style={[styles.bottomSugBar, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
              {/* Selected meme preview box if a meme has been chosen */}
              {newSugMemeUrl.length > 0 && (
                <View style={styles.selectedMemeBox}>
                  <Image source={{ uri: newSugMemeUrl }} style={styles.selectedMemeThumb} />
                  <View style={{ flex: 1, justifyContent: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                      <CheckCircle2 size={12} color="#16A34A" strokeWidth={3} />
                      <Text style={styles.selectedMemeBadgeLabel}>Görsel Eklendi</Text>
                    </View>
                    <TextInput
                      value={newSugMemeTitle}
                      onChangeText={setNewSugMemeTitle}
                      placeholder="Başlık ekle (isteğe bağlı)..."
                      placeholderTextColor="#94A3B8"
                      style={styles.selectedMemeTitleInput}
                      maxLength={60}
                    />
                  </View>
                  <Pressable
                    onPress={() => {
                      setNewSugMemeUrl('');
                      setNewSugMemeTitle('');
                    }}
                    style={styles.removeMemeBtn}
                    accessibilityLabel="Görseli kaldır"
                  >
                    <X size={16} color="#000000" strokeWidth={3} />
                  </Pressable>
                </View>
              )}

              <View style={styles.bottomInputRow}>
                {/* Pick from device icon */}
                <Pressable
                  onPress={handlePickFromDevice}
                  style={[
                    styles.attachActionBtn,
                    { backgroundColor: CARTOON_COLORS.green },
                  ]}
                  accessibilityLabel="Cihazdan Fotoğraf/Video Yükle"
                >
                  <ImageIcon size={19} color="#000000" strokeWidth={2.6} />
                </Pressable>

                {/* Paste Link icon */}
                <Pressable
                  onPress={() => setLinkModalVisible(true)}
                  style={[
                    styles.attachActionBtn,
                    { backgroundColor: CARTOON_COLORS.pastelPurple },
                  ]}
                  accessibilityLabel="Link Yapıştır"
                >
                  <Link2 size={18} color="#000000" strokeWidth={2.6} />
                </Pressable>

                {/* Search system memes icon */}
                <Pressable
                  onPress={() => setMemeSearchModalVisible(true)}
                  style={[
                    styles.attachActionBtn,
                    { backgroundColor: CARTOON_COLORS.yellow },
                  ]}
                  accessibilityLabel="Sistemdeki Memeleri Ara"
                >
                  <Search size={18} color="#000000" strokeWidth={2.6} />
                </Pressable>

                {/* Comment input */}
                <View style={styles.bottomTextInputBox}>
                  <TextInput
                    value={newSugComment}
                    onChangeText={setNewSugComment}
                    placeholder={
                      newSugMemeUrl
                        ? 'Yorumunu ekle (Örn: Bu sahne tam olarak...)'
                        : 'Öneri yorumu yaz...'
                    }
                    placeholderTextColor="#64748B"
                    style={styles.bottomTextInput}
                  />
                </View>

                {/* Submit Suggestion Button */}
                <Pressable
                  onPress={handleSubmitSuggestion}
                  disabled={isSubmittingSug}
                  style={[
                    styles.sendSugBtn,
                    isSubmittingSug && { opacity: 0.6 },
                  ]}
                >
                  {isSubmittingSug ? (
                    <ActivityIndicator size="small" color="#000000" />
                  ) : (
                    <Send size={18} color="#000000" strokeWidth={2.8} />
                  )}
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      )}

      {/* ======================================================== */}
      {/* LINK INPUT MODAL (Paste direct image/video URL) */}
      {/* ======================================================== */}
      <Modal
        visible={linkModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setLinkModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.newReqModalOverlay}
        >
          <View style={styles.linkModalCard}>
            <View style={styles.linkModalCardShadow} />
            <View style={styles.linkModalCardInner}>
              <CartoonCornerGloss size="md" top={3} left={5} />

              <View style={styles.linkModalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Link2 size={20} color="#000000" strokeWidth={2.8} />
                  <Text style={styles.linkModalTitle}>Meme Linki Yapıştır</Text>
                </View>
                <Pressable
                  onPress={() => setLinkModalVisible(false)}
                  style={styles.newReqCloseBtn}
                >
                  <X size={16} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>

              <Text style={styles.linkModalSubtitle}>
                İnternetteki bir meme görselinin veya videosunun doğrudan bağlantısını girin.
              </Text>

              <Text style={styles.inputLabel}>Görsel / Video Linki (URL) *</Text>
              <TextInput
                value={linkUrlInput}
                onChangeText={setLinkUrlInput}
                placeholder="https://example.com/meme.jpg"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                style={styles.cartoonInput}
              />

              <Text style={styles.inputLabel}>Başlık / Not (İsteğe bağlı)</Text>
              <TextInput
                value={linkTitleInput}
                onChangeText={setLinkTitleInput}
                placeholder="Örn: Gülümseyen köpek meme'i"
                placeholderTextColor="#94A3B8"
                style={styles.cartoonInput}
              />

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                <CartoonButton
                  label="Vazgeç"
                  bgColor="#E2E8F0"
                  onPress={() => setLinkModalVisible(false)}
                  style={{ flex: 1 }}
                />
                <CartoonButton
                  label="Meme'i Ekle 📎"
                  bgColor={CARTOON_COLORS.green}
                  onPress={handleApplyLink}
                  style={{ flex: 1.4 }}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ======================================================== */}
      {/* NEW REQUEST MODAL (Ask Community to Find a Meme) */}
      {/* ======================================================== */}
      <Modal
        visible={newRequestModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setNewRequestModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.newReqModalOverlay}
        >
          <View style={styles.newReqModalCard}>
            {/* 3D Black Shadow */}
            <View style={styles.newReqModalCardShadow} />

            <View style={styles.newReqModalCardInner}>
              <CartoonCornerGloss size="lg" top={4} left={6} />

              {/* Modal Header */}
              <View style={styles.newReqHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 24 }}>🕵️‍♂️</Text>
                  <Text style={styles.newReqHeaderTitle}>Aklındaki Meme'i Tarif Et</Text>
                </View>
                <Pressable
                  onPress={() => setNewRequestModalVisible(false)}
                  style={styles.newReqCloseBtn}
                >
                  <X size={18} color="#000000" strokeWidth={3} />
                </Pressable>
              </View>

              <Text style={styles.newReqHeaderSubtitle}>
                Görselini hatırlayamadığın sahneyi, replikleri ve kişileri anlat; topluluk sana bulsun!
              </Text>

              {/* Form Inputs */}
              <ScrollView
                style={{ maxHeight: 260 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {/* Title Input */}
                <Text style={styles.inputLabel}>Başlık / Kısa Tanım *</Text>
                <TextInput
                  value={newReqTitle}
                  onChangeText={setNewReqTitle}
                  placeholder="Örn: Masada sebze tabağı önünde oturan kediye bağıran kadın"
                  placeholderTextColor="#94A3B8"
                  style={styles.cartoonInput}
                  maxLength={100}
                />

                {/* Detailed Description Input */}
                <Text style={styles.inputLabel}>Detaylı Tasvir / Sahne *</Text>
                <TextInput
                  value={newReqDescription}
                  onChangeText={setNewReqDescription}
                  placeholder="Sahneyi ayrıntılı anlat: Kimler var? Ne yapıyorlar? Ne konuşuluyor? Çizim mi gerçek mi?"
                  placeholderTextColor="#94A3B8"
                  style={[styles.cartoonInput, styles.cartoonInputArea]}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />

                {/* Tags Input */}
                <Text style={styles.inputLabel}>Etiketler (Virgülle ayırın)</Text>
                <TextInput
                  value={newReqTags}
                  onChangeText={setNewReqTags}
                  placeholder="kedi, bağıran kadın, tartışma, sarışın"
                  placeholderTextColor="#94A3B8"
                  style={styles.cartoonInput}
                />
              </ScrollView>

              {/* Submit Button */}
              <View style={styles.newReqActionsRow}>
                <CartoonButton
                  label={isCreatingRequest ? 'Yayınlanıyor...' : 'Talebi Topluluğa Sor 🚀'}
                  bgColor={CARTOON_COLORS.yellow}
                  onPress={handleCreateRequest}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ======================================================== */}
      {/* FULL SYSTEM MEME SEARCH & PICKER MODAL */}
      {/* ======================================================== */}
      <Modal
        visible={memeSearchModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMemeSearchModalVisible(false)}
      >
        <View style={styles.pickerModalContainer}>
          <View style={styles.pickerModalInner}>
            {/* Header */}
            <View style={[styles.pickerModalHeader, { paddingTop: Math.max(insets.top + 8, 20) }]}>
              <Pressable
                onPress={() => setMemeSearchModalVisible(false)}
                style={styles.backBtn}
              >
                <CartoonCornerGloss size="sm" top={2.5} left={3} />
                <ArrowLeft size={22} color="#000000" strokeWidth={3} />
              </Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.pickerModalHeaderTitle}>Sistemden Meme Seç</Text>
              <Text style={styles.pickerModalHeaderSubtitle}>
                {systemMemes.length} kayıtlı meme arasından ara & seç
              </Text>
            </View>
            <View style={{ width: 40 }} />
          </View>

          {/* Search Box & Quick Tags */}
          <View style={styles.pickerSearchBoxWrapper}>
            <View style={styles.pickerSearchBox}>
              <Search size={18} color="#000000" strokeWidth={2.6} style={{ marginRight: 8 }} />
              <TextInput
                value={pickerSearchQuery}
                onChangeText={setPickerSearchQuery}
                placeholder="Başlık, etiket veya kullanıcı ara (örn: kedi, doge)..."
                placeholderTextColor="#64748B"
                style={styles.pickerSearchInput}
                autoCorrect={false}
              />
              {pickerSearchQuery.length > 0 && (
                <Pressable onPress={() => setPickerSearchQuery('')} style={{ padding: 4 }}>
                  <X size={16} color="#000000" strokeWidth={2.8} />
                </Pressable>
              )}
            </View>

            {/* Quick Tag Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pickerTagsScroll}
            >
              {SYSTEM_MEME_TAGS.map((tag) => {
                const isSelected = pickerSelectedTag === tag;
                return (
                  <Pressable
                    key={tag}
                    onPress={() => setPickerSelectedTag(tag)}
                    style={[
                      styles.pickerTagChip,
                      isSelected && styles.pickerTagChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pickerTagChipText,
                        isSelected && styles.pickerTagChipTextActive,
                      ]}
                    >
                      {tag === 'Tümü' ? 'Tümü' : `#${tag}`}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Results Grid / List */}
          <ScrollView
            contentContainerStyle={styles.pickerResultsContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.pickerCountRow}>
              <Text style={styles.pickerCountText}>
                Bulunan Memeler ({pickerFilteredMemes.length})
              </Text>
              {isLoadingSystemMemes && (
                <ActivityIndicator size="small" color="#000000" />
              )}
            </View>

            {pickerFilteredMemes.length === 0 ? (
              <View style={styles.pickerEmptyBox}>
                <Text style={{ fontSize: 36, marginBottom: 8 }}>🔍</Text>
                <Text style={styles.pickerEmptyTitle}>Meme Bulunamadı</Text>
                <Text style={styles.pickerEmptyDesc}>
                  "{pickerSearchQuery}" için eşleşen meme bulunamadı. Aşağıdan doğrudan harici görsel linki girebilirsiniz.
                </Text>
              </View>
            ) : (
              <View style={styles.pickerGrid}>
                {pickerFilteredMemes.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => handleSelectMemeFromSearch(item)}
                    style={styles.pickerGridItem}
                  >
                    <View style={styles.pickerGridItemShadow} />
                    <View style={styles.pickerGridItemInner}>
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={styles.pickerGridThumb}
                        resizeMode="cover"
                      />
                      <CartoonCornerGloss size="xs" top={3} left={4} />

                      <View style={styles.pickerGridInfo}>
                        <Text style={styles.pickerGridTitle} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={styles.pickerGridUploader} numberOfLines={1}>
                          @{item.uploaderNickname || 'anonim'}
                        </Text>
                      </View>

                      <View style={styles.pickerSelectActionBtn}>
                        <Check size={12} color="#000000" strokeWidth={3.5} />
                        <Text style={styles.pickerSelectActionBtnText}>Bu Meme'i Seç</Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}

            {/* Custom URL Fallback Accordion */}
            <View style={styles.customUrlSection}>
              <Pressable
                onPress={() => setShowCustomUrlSection(!showCustomUrlSection)}
                style={styles.customUrlToggleBtn}
              >
                <Text style={styles.customUrlToggleText}>
                  {showCustomUrlSection
                    ? '▲ Harici Görsel Bağlantısı Girişini Gizle'
                    : '🔗 Sistemde yok mu? Harici Görsel Linki Yapıştır'}
                </Text>
              </Pressable>

              {showCustomUrlSection && (
                <View style={styles.customUrlInputRow}>
                  <TextInput
                    value={customUrlInput}
                    onChangeText={setCustomUrlInput}
                    placeholder="https://... görsel bağlantısı girin"
                    placeholderTextColor="#94A3B8"
                    style={styles.customUrlInput}
                    autoCapitalize="none"
                  />
                  <Pressable
                    onPress={() => {
                      if (customUrlInput.trim().length > 0) {
                        handleSelectMemeFromSearch({
                          title: 'Özel Görsel Bağlantısı',
                          imageUrl: customUrlInput.trim(),
                        });
                      }
                    }}
                    style={styles.customUrlConfirmBtn}
                  >
                    <Text style={styles.customUrlConfirmBtnText}>Seç 🎯</Text>
                  </Pressable>
                </View>
              )}
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
          </View>
        </View>
      </Modal>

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
  // Request Card
  requestCard: {
    position: 'relative',
    marginBottom: 16,
  },
  requestCardShadow: {
    position: 'absolute',
    top: 5,
    left: 4,
    right: -4,
    bottom: -5,
    backgroundColor: '#000000',
    borderRadius: 20,
  },
  requestCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 20,
    padding: 14,
    position: 'relative',
  },
  reqHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  reqUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqUserName: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  reqTime: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#64748B',
  },
  statusBadgeSolved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeTextSolved: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
  statusBadgeOpen: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeTextOpen: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
  reqTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
    lineHeight: 22,
    marginBottom: 6,
  },
  reqDescription: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 10,
  },
  reqTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  reqTagBadge: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  reqTagText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#000000',
  },
  solvedPreviewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: CARTOON_COLORS.green,
    borderRadius: 14,
    padding: 8,
    marginBottom: 12,
  },
  solvedPreviewThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  solvedPreviewLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#15803D',
  },
  solvedPreviewTitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#000000',
  },
  reqFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
  },
  reqStatsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  reqStatsText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#475569',
  },
  reqActionBtn: {
    backgroundColor: CARTOON_COLORS.pink,
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  reqActionBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#FFFFFF',
  },

  // Detail Screen Full Overlay
  detailScreenOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 100,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  modalHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 3,
    borderBottomColor: '#000000',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalShareBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  modalHeaderSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#64748B',
  },
  modalScrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  detailOriginalCard: {
    position: 'relative',
    marginBottom: 20,
  },
  detailOriginalCardShadow: {
    position: 'absolute',
    top: 5,
    left: 4,
    right: -4,
    bottom: -5,
    backgroundColor: '#000000',
    borderRadius: 20,
  },
  detailOriginalCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 20,
    padding: 16,
  },
  detailTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 19,
    color: '#000000',
    lineHeight: 25,
    marginBottom: 8,
  },
  detailDescription: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 14,
    color: '#1E293B',
    lineHeight: 20,
    marginBottom: 12,
  },

  // PINNED DOĞRU MEME CARD
  pinnedSectionWrapper: {
    position: 'relative',
    marginBottom: 24,
  },
  pinnedCardShadow: {
    position: 'absolute',
    top: 6,
    left: 5,
    right: -5,
    bottom: -6,
    backgroundColor: '#000000',
    borderRadius: 24,
  },
  pinnedCardInner: {
    backgroundColor: CARTOON_COLORS.pastelGreen,
    borderWidth: 3,
    borderColor: '#000000',
    borderRadius: 24,
    padding: 16,
  },
  pinnedHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pinnedHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pinnedHeaderBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  unmarkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  unmarkBtnText: {
    ...CARTOON_FONTS.bold,
    fontSize: 10,
    color: '#DC2626',
  },
  pinnedImageWrapper: {
    width: '100%',
    height: 220,
    backgroundColor: '#000000',
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#000000',
    overflow: 'hidden',
    marginBottom: 12,
  },
  pinnedMemeImage: {
    width: '100%',
    height: '100%',
  },
  pinnedInfoRow: {
    marginBottom: 10,
  },
  pinnedMemeTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
    marginBottom: 4,
  },
  pinnedCommentText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#334155',
    fontStyle: 'italic',
  },
  pinnedSuggesterFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  addAsMemeBtn: {
    width: '100%',
    marginTop: 12,
  },
  addAsMemeBtnFace: {
    width: '100%',
    paddingVertical: 10,
  },
  suggesterMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  suggesterMiniName: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#000000',
  },

  // Suggestions Section
  suggestionsHeaderRow: {
    marginBottom: 12,
  },
  suggestionsHeaderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
  },
  ownerHintText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#15803D',
    marginTop: 4,
  },
  noSuggestionsBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  noSuggestionsTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
    marginBottom: 4,
  },
  noSuggestionsDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  sugCard: {
    position: 'relative',
    marginBottom: 14,
  },
  sugCardShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    backgroundColor: '#000000',
    borderRadius: 18,
  },
  sugCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 12,
  },
  sugUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sugAvatarBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 1.8,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sugUserName: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  sugBadgeBox: {
    backgroundColor: '#FEF08A',
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  sugBadgeText: {
    ...CARTOON_FONTS.bold,
    fontSize: 9,
    color: '#000000',
  },
  sugTime: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 10,
    color: '#64748B',
  },
  upvoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  upvoteBtnActive: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderColor: '#000000',
  },
  upvoteBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
  },
  sugImageWrapper: {
    width: '100%',
    height: 195,
    backgroundColor: '#0F172A',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
    overflow: 'hidden',
    marginBottom: 8,
    position: 'relative',
  },
  expandHintIcon: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sugMemeImage: {
    width: '100%',
    height: '100%',
  },
  sugMemeTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
    marginBottom: 4,
  },
  sugCommentText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 8,
  },
  markAsCorrectBar: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: '#F1F5F9',
  },
  markCorrectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingVertical: 8,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  markCorrectBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },

  // Bottom Suggestion Input Bar
  bottomSugBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 3,
    borderTopColor: '#000000',
    paddingHorizontal: 12,
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 8,
  },
  openPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 8,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  openPickerBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  selectedMemeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF9C3',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    padding: 8,
    gap: 10,
    marginBottom: 8,
  },
  selectedMemeThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#000000',
  },
  selectedMemeBadgeLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 10,
    color: '#15803D',
  },
  selectedMemeTitleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  selectedMemeTitleInput: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#000000',
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  changeMemeBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  changeMemeBtnText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#000000',
  },
  removeMemeBtn: {
    padding: 4,
  },
  // Picker Modal Styles
  pickerModalContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  pickerModalInner: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  pickerModalHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 3,
    borderBottomColor: '#000000',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerModalHeaderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  pickerModalHeaderSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#64748B',
  },
  pickerSearchBoxWrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 2,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 8,
  },
  pickerSearchInput: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
  },
  pickerTagsScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 4,
  },
  pickerTagChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  pickerTagChipActive: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderColor: '#000000',
  },
  pickerTagChipText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#475569',
  },
  pickerTagChipTextActive: {
    color: '#000000',
    ...CARTOON_FONTS.extraBold,
  },
  pickerResultsContent: {
    padding: 14,
    paddingBottom: 60,
  },
  pickerCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pickerCountText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  pickerEmptyBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  pickerEmptyTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
    marginBottom: 6,
  },
  pickerEmptyDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  pickerGridItem: {
    width: '48%',
    position: 'relative',
    marginBottom: 8,
  },
  pickerGridItemShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    backgroundColor: '#000000',
    borderRadius: 18,
  },
  pickerGridItemInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 8,
    position: 'relative',
  },
  pickerGridThumb: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#000000',
    marginBottom: 6,
  },
  pickerGridInfo: {
    marginBottom: 6,
  },
  pickerGridTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
    lineHeight: 16,
    marginBottom: 2,
  },
  pickerGridUploader: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 10,
    color: '#64748B',
  },
  pickerSelectActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 10,
    paddingVertical: 5,
  },
  pickerSelectActionBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
  },
  customUrlSection: {
    marginTop: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    padding: 12,
  },
  customUrlToggleBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  customUrlToggleText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#3B82F6',
  },
  customUrlInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  customUrlInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#000000',
  },
  customUrlConfirmBtn: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  customUrlConfirmBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  bottomInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attachMemeBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomTextInputBox: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    justifyContent: 'center',
  },
  bottomTextInput: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
  },
  sendSugBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  urlInputRow: {
    marginTop: 6,
  },
  urlInput: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#334155',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  // New Request Modal Overlay
  newReqModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  newReqModalCard: {
    width: '100%',
    maxWidth: 420,
    position: 'relative',
  },
  newReqModalCardShadow: {
    position: 'absolute',
    top: 6,
    left: 5,
    right: -5,
    bottom: -6,
    backgroundColor: '#000000',
    borderRadius: 24,
  },
  newReqModalCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#000000',
    borderRadius: 24,
    padding: 18,
    maxHeight: '92%',
  },
  newReqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  newReqHeaderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  newReqCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newReqHeaderSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 14,
  },
  inputLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
    marginBottom: 4,
    marginTop: 8,
  },
  cartoonInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
  },
  cartoonInputArea: {
    height: 85,
    textAlignVertical: 'top',
  },
  newReqActionsRow: {
    marginTop: 14,
    width: '100%',
    paddingBottom: 2,
  },
  // Link Modal Styles
  linkModalCard: {
    width: '100%',
    maxWidth: 400,
    position: 'relative',
  },
  linkModalCardShadow: {
    position: 'absolute',
    top: 6,
    left: 5,
    right: -5,
    bottom: -6,
    backgroundColor: '#000000',
    borderRadius: 24,
  },
  linkModalCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#000000',
    borderRadius: 24,
    padding: 18,
  },
  linkModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  linkModalTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  linkModalSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 12,
  },
});
