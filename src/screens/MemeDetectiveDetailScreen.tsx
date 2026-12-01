import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { memeRequestsService } from '../services/memeRequestsService';
import { MemeRequestItem, MemeSuggestion } from '../types/memeRequest';
import { UserProfile, memesApi, resolveMediaUrl } from '../services/api';

const SYSTEM_MEME_TAGS = ['Tümü', 'hamster', 'yazılımcı', 'kedi', 'doge', 'sınav', 'pazartesi', 'cuma', 'ofis', 'komik'];

interface MemeDetectiveDetailScreenProps {
  request: MemeRequestItem;
  currentUser?: UserProfile | null;
  isAdmin?: boolean;
  onBack: () => void;
  onRequestUpdated?: (updated: MemeRequestItem) => void;
  onAddAsMeme?: (mediaUrl: string) => void;
}

export const MemeDetectiveDetailScreen: React.FC<MemeDetectiveDetailScreenProps> = ({
  request: initialRequest,
  currentUser,
  isAdmin = false,
  onBack,
  onRequestUpdated,
  onAddAsMeme,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedRequest, setSelectedRequest] = useState<MemeRequestItem>(initialRequest);

  // New Suggestion Form State
  const [newSugComment, setNewSugComment] = useState('');
  const [newSugMemeUrl, setNewSugMemeUrl] = useState('');
  const [newSugMemeTitle, setNewSugMemeTitle] = useState('');
  const [isSubmittingSug, setIsSubmittingSug] = useState(false);

  // System Meme Search & Picker State
  const [memeSearchModalVisible, setMemeSearchModalVisible] = useState(false);
  const [pickerSearchQuery, setPickerSearchQuery] = useState('');
  const [pickerSelectedTag, setPickerSelectedTag] = useState('Tümü');
  const [systemMemes, setSystemMemes] = useState<any[]>([]);
  const [isLoadingSystemMemes, setIsLoadingSystemMemes] = useState(false);

  // Link Input Modal State
  const [linkModalVisible, setLinkModalVisible] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('');
  const [linkTitleInput, setLinkTitleInput] = useState('');
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title?: string } | null>(null);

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

  // Filtered system memes in picker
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

  // Pick from device gallery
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
        setNewSugMemeTitle('');
      }
    } catch {
      Alert.alert('Hata', 'Görsel seçilirken bir problem oluştu.');
    }
  };

  // Apply external image/video link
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
    setNewSugMemeTitle(linkTitleInput.trim());
    setLinkModalVisible(false);
    setLinkUrlInput('');
    setLinkTitleInput('');
  };

  // Owner check
  const isOwnerOfSelected = useMemo(() => {
    if (!selectedRequest || !currentUser) return false;
    return (
      selectedRequest.userId === currentUser.id ||
      Boolean(currentUser.username && selectedRequest.userName.toLowerCase() === currentUser.username.toLowerCase()) ||
      isAdmin
    );
  }, [selectedRequest, currentUser, isAdmin]);

  // Mark as Correct
  const handleMarkAsCorrect = async (suggestion: MemeSuggestion) => {
    if (!selectedRequest) return;
    if (!isOwnerOfSelected) {
      Alert.alert('Yetki Yok 🔒', 'Doğru meme yalnızca talebi açan kullanıcı veya moderatör tarafından seçilebilir.');
      return;
    }
    try {
      const updated = await memeRequestsService.markAsCorrect(selectedRequest.id, suggestion.id);
      setSelectedRequest({ ...updated });
      onRequestUpdated?.({ ...updated });
      Alert.alert('Harika! 🎉', 'Doğru meme başarıyla işaretlendi. Talep çözüldü olarak güncellendi.');
    } catch {
      Alert.alert('Hata', 'İşlem gerçekleştirilemedi.');
    }
  };

  // Unmark Correct
  const handleUnmarkCorrect = async () => {
    if (!selectedRequest) return;
    try {
      const updated = await memeRequestsService.unmarkCorrect(selectedRequest.id);
      setSelectedRequest({ ...updated });
      onRequestUpdated?.({ ...updated });
      Alert.alert('İşaret Kaldırıldı', 'Gönderi yeniden çözüm bekleyenler arasına alındı.');
    } catch {
      Alert.alert('Hata', 'İşlem gerçekleştirilemedi.');
    }
  };

  // Upvote
  const handleToggleUpvote = async (suggestionId: string) => {
    if (!selectedRequest) return;
    try {
      await memeRequestsService.toggleUpvote(selectedRequest.id, suggestionId);
      const data = await memeRequestsService.getRequests();
      const refreshed = data.find((r) => r.id === selectedRequest.id);
      if (refreshed) {
        setSelectedRequest({ ...refreshed });
        onRequestUpdated?.({ ...refreshed });
      }
    } catch (err) {
      console.warn('Upvote failed:', err);
    }
  };

  // Submit Suggestion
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
      const refreshed = data.find((r) => r.id === selectedRequest.id);
      if (refreshed) {
        setSelectedRequest({ ...refreshed });
        onRequestUpdated?.({ ...refreshed });
      }

      Alert.alert('Önerin Gönderildi! 🎉', 'Meme önerin eklendi. Gönderi sahibi bunu doğru meme olarak işaretleyebilir.');
    } catch {
      Alert.alert('Hata', 'Öneri eklenirken bir problem oluştu.');
    } finally {
      setIsSubmittingSug(false);
    }
  };

  // Pinned Suggestion
  const pinnedSuggestion = useMemo(() => {
    if (!selectedRequest || selectedRequest.status !== 'SOLVED' || !selectedRequest.correctSuggestionId) {
      return null;
    }
    return selectedRequest.suggestions.find((s) => s.id === selectedRequest.correctSuggestionId) || null;
  }, [selectedRequest]);

  // Other Suggestions
  const otherSuggestions = useMemo(() => {
    if (!selectedRequest) return [];
    if (!pinnedSuggestion) return selectedRequest.suggestions;
    return selectedRequest.suggestions.filter((s) => s.id !== pinnedSuggestion.id);
  }, [selectedRequest, pinnedSuggestion]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.modalContainer}
    >
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 20) }]}>
        <View style={styles.headerLeft}>
          <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Geri dön">
            <CartoonCornerGloss size="sm" top={2.5} left={3} />
            <ArrowLeft size={22} color="#000000" strokeWidth={3} />
          </Pressable>
          <View style={styles.headerTextWrap}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.headerEmoji}>🕵️‍♂️</Text>
              <Text style={styles.headerTitle} numberOfLines={1}>
                Meme Dedektifi
              </Text>
            </View>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              Topluluk Çözüm Odası
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            Share.share({
              message: `Meme'ini Bul'da bu kayıp meme aranıyor: "${selectedRequest.title}" - Biliyorsan sen de öneride bulun!`,
            });
          }}
          style={styles.modalShareBtn}
          accessibilityLabel="Paylaş"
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

        {/* PINNED SECTION: DOĞRU MEME */}
        {pinnedSuggestion && (
          <View style={styles.pinnedSectionWrapper}>
            <View style={styles.pinnedCardShadow} />
            <View style={styles.pinnedCardInner}>
              <CartoonCornerGloss size="lg" top={4} left={6} />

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
                  onPress={() => onAddAsMeme(pinnedSuggestion.memeUrl)}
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

        {/* COMMUNITY SUGGESTIONS */}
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
          otherSuggestions.map((sug) => (
            <View key={sug.id} style={styles.sugCard}>
              <View style={styles.sugCardShadow} />
              <View style={styles.sugCardInner}>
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

                {sug.memeTitle && (
                  <Text style={styles.sugMemeTitle}>{sug.memeTitle}</Text>
                )}
                {sug.comment && (
                  <Text style={styles.sugCommentText}>{sug.comment}</Text>
                )}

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
          ))
        )}
      </ScrollView>

      {/* BOTTOM SUGGESTION INPUT BAR */}
      <View style={[styles.bottomSugBar, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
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
          <Pressable
            onPress={handlePickFromDevice}
            style={[styles.attachActionBtn, { backgroundColor: CARTOON_COLORS.green }]}
            accessibilityLabel="Cihazdan Fotoğraf/Video Yükle"
          >
            <ImageIcon size={19} color="#000000" strokeWidth={2.6} />
          </Pressable>

          <Pressable
            onPress={() => setLinkModalVisible(true)}
            style={[styles.attachActionBtn, { backgroundColor: CARTOON_COLORS.pastelPurple }]}
            accessibilityLabel="Link Yapıştır"
          >
            <Link2 size={18} color="#000000" strokeWidth={2.6} />
          </Pressable>

          <Pressable
            onPress={() => setMemeSearchModalVisible(true)}
            style={[styles.attachActionBtn, { backgroundColor: CARTOON_COLORS.yellow }]}
            accessibilityLabel="Sistemdeki Memeleri Ara"
          >
            <Search size={18} color="#000000" strokeWidth={2.6} />
          </Pressable>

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

          <Pressable
            onPress={handleSubmitSuggestion}
            disabled={isSubmittingSug}
            style={[styles.sendSugBtn, isSubmittingSug && { opacity: 0.6 }]}
          >
            {isSubmittingSug ? (
              <ActivityIndicator size="small" color="#000000" />
            ) : (
              <Send size={18} color="#000000" strokeWidth={2.8} />
            )}
          </Pressable>
        </View>
      </View>

      {/* LINK INPUT MODAL */}
      <Modal
        visible={linkModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setLinkModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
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
                  style={styles.closeBtn}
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
                  label="Ekle"
                  bgColor={CARTOON_COLORS.green}
                  onPress={handleApplyLink}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MEME SEARCH & PICKER MODAL */}
      <Modal
        visible={memeSearchModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setMemeSearchModalVisible(false)}
      >
        <View style={[styles.pickerContainer, { paddingTop: Math.max(insets.top, 20) }]}>
          <View style={styles.pickerHeader}>
            <Pressable
              onPress={() => setMemeSearchModalVisible(false)}
              style={styles.backBtn}
            >
              <CartoonCornerGloss size="sm" top={2.5} left={3} />
              <ArrowLeft size={22} color="#000000" strokeWidth={3} />
            </Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.pickerHeaderTitle}>Sistemdeki Memelerden Seç</Text>
              <Text style={styles.pickerHeaderSubtitle}>Aklındaki meme sisteme daha önce yüklenmiş olabilir</Text>
            </View>
            <View style={{ width: 44 }} />
          </View>

          <View style={styles.pickerSearchRow}>
            <View style={styles.pickerSearchInputWrap}>
              <Search size={18} color="#64748B" strokeWidth={2.4} style={{ marginLeft: 10 }} />
              <TextInput
                value={pickerSearchQuery}
                onChangeText={setPickerSearchQuery}
                placeholder="Meme başlığı veya etiket ara..."
                placeholderTextColor="#94A3B8"
                style={styles.pickerSearchInput}
              />
              {pickerSearchQuery.length > 0 && (
                <Pressable onPress={() => setPickerSearchQuery('')} style={{ padding: 6 }}>
                  <X size={16} color="#64748B" strokeWidth={2.5} />
                </Pressable>
              )}
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pickerTagsScroll}
            style={{ maxHeight: 44 }}
          >
            {SYSTEM_MEME_TAGS.map((t) => {
              const active = pickerSelectedTag === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setPickerSelectedTag(t)}
                  style={[styles.pickerTagPill, active && styles.pickerTagPillActive]}
                >
                  <Text style={[styles.pickerTagPillText, active && styles.pickerTagPillTextActive]}>
                    {t === 'Tümü' ? 'Tümü' : `#${t}`}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {isLoadingSystemMemes ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator size="large" color="#FFE600" />
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.pickerGridContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.pickerGrid}>
                {pickerFilteredMemes.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => handleSelectMemeFromSearch(m)}
                    style={styles.pickerMemeCard}
                  >
                    <Image source={{ uri: m.imageUrl }} style={styles.pickerMemeImg} resizeMode="cover" />
                    <View style={styles.pickerMemeOverlay}>
                      <Text style={styles.pickerMemeTitle} numberOfLines={1}>{m.title}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          )}
        </View>
      </Modal>

      <ImageLightboxModal
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 3,
    borderBottomColor: '#000000',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  },
  headerSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#64748B',
  },
  modalShareBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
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
  reqHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  reqUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
    fontSize: 11,
    color: '#000000',
  },
  statusBadgeOpen: {
    backgroundColor: '#FEF08A',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeTextOpen: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#854D0E',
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
  reqTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reqTagBadge: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reqTagText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#475569',
  },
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
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#16A34A',
  },
  selectedMemeTitleInput: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#000000',
    padding: 0,
  },
  removeMemeBtn: {
    padding: 6,
  },
  bottomInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attachActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomTextInputBox: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#000000',
    paddingHorizontal: 12,
    height: 40,
    justifyContent: 'center',
  },
  bottomTextInput: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#000000',
    padding: 0,
  },
  sendSugBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  linkModalCard: {
    width: '100%',
    maxWidth: 420,
    position: 'relative',
  },
  linkModalCardShadow: {
    position: 'absolute',
    top: 6,
    left: 6,
    right: -6,
    bottom: -6,
    backgroundColor: '#000000',
    borderRadius: 24,
  },
  linkModalCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#000000',
    borderRadius: 24,
    padding: 20,
  },
  linkModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  linkModalTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  linkModalSubtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#64748B',
    marginBottom: 14,
    lineHeight: 16,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
    marginBottom: 6,
    marginTop: 8,
  },
  cartoonInput: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 14,
    color: '#000000',
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pickerContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 3,
    borderBottomColor: '#000000',
  },
  pickerHeaderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
  },
  pickerHeaderSubtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#64748B',
  },
  pickerSearchRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pickerSearchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 16,
    height: 42,
  },
  pickerSearchInput: {
    flex: 1,
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#000000',
    paddingHorizontal: 10,
  },
  pickerTagsScroll: {
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  pickerTagPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
  },
  pickerTagPillActive: {
    backgroundColor: CARTOON_COLORS.yellow,
  },
  pickerTagPillText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#000000',
  },
  pickerTagPillTextActive: {
    ...CARTOON_FONTS.extraBold,
  },
  pickerGridContent: {
    padding: 16,
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  pickerMemeCard: {
    width: '47.5%',
    height: 150,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000000',
    overflow: 'hidden',
  },
  pickerMemeImg: {
    width: '100%',
    height: '100%',
  },
  pickerMemeOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pickerMemeTitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
});
