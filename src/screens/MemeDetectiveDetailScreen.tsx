import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { ImageLightboxModal } from '../components/ImageLightboxModal';
import { DetectiveDetailOverlay } from '../components/detective/DetectiveDetailOverlay';
import { DetectiveLinkModal } from '../components/detective/DetectiveLinkModal';
import { DetectiveSystemMemePickerModal } from '../components/detective/DetectiveSystemMemePickerModal';
import { memeRequestsService } from '../services/memeRequestsService';
import { MemeRequestItem, MemeSuggestion } from '../types/memeRequest';
import { UserProfile, getEffectiveAdminPermissions, memesApi, resolveMediaUrl } from '../services/api';

interface MemeDetectiveDetailScreenProps {
  request: MemeRequestItem;
  currentUser?: UserProfile | null;
  isAdmin?: boolean;
  onBack: () => void;
  onRequestUpdated?: (updated: MemeRequestItem) => void;
  onAddAsMeme?: (
    mediaUrl: string,
    requestId?: string,
    suggestionId?: string,
    pendingMemeId?: string
  ) => void;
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
  const [newSugMediaMeta, setNewSugMediaMeta] = useState<{
    mediaType: 'image' | 'video';
    fileName?: string | null;
    mimeType?: string | null;
  } | null>(null);
  const [isSubmittingSug, setIsSubmittingSug] = useState(false);
  const [isDeletingRequest, setIsDeletingRequest] = useState(false);
  const canApproveUploads = isAdmin && getEffectiveAdminPermissions(currentUser).manageUploads;

  // System Meme Search & Picker State
  const [memeSearchModalVisible, setMemeSearchModalVisible] = useState(false);
  const [pickerSearchQuery, setPickerSearchQuery] = useState('');
  const [pickerSelectedTag, setPickerSelectedTag] = useState('Tümü');
  const [systemMemes, setSystemMemes] = useState<any[]>([]);
  const [isLoadingSystemMemes, setIsLoadingSystemMemes] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [showCustomUrlSection, setShowCustomUrlSection] = useState(false);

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

  useFocusEffect(
    useCallback(() => {
      let active = true;
      memeRequestsService
        .getRequests()
        .then((allRequests) => {
          if (!active) return;
          const fresh = allRequests.find((r) => r.id === initialRequest.id);
          if (fresh) {
            setSelectedRequest(fresh);
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [initialRequest.id])
  );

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
    setNewSugMediaMeta(null);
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
        setNewSugMemeTitle('');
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
    setNewSugMediaMeta(null);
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

  const performDeleteRequest = async (requestId: string) => {
    setIsDeletingRequest(true);
    try {
      await memeRequestsService.deleteRequest(requestId);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert('Dedektif gönderisi silindi.');
      } else {
        Alert.alert('Silindi', 'Dedektif gönderisi silindi.');
      }
      onBack();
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
        mediaType: newSugMediaMeta?.mediaType,
        fileName: newSugMediaMeta?.fileName,
        mimeType: newSugMediaMeta?.mimeType,
      });

      setNewSugComment('');
      setNewSugMemeUrl('');
      setNewSugMemeTitle('');
      setNewSugMediaMeta(null);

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
    <View style={{ flex: 1 }}>
      <DetectiveDetailOverlay
        asScreen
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
        onClose={onBack}
        onUnmarkCorrect={handleUnmarkCorrect}
        onMarkAsCorrect={handleMarkAsCorrect}
        onToggleUpvote={handleToggleUpvote}
        onOpenLightbox={setLightboxImage}
        onAddAsMeme={onAddAsMeme}
        canAdminAddToSystem={canApproveUploads}
        onDeleteRequest={isOwnerOfSelected ? handleDeleteRequest : undefined}
        isDeletingRequest={isDeletingRequest}
        onPickFromDevice={handlePickFromDevice}
        onOpenLinkModal={() => setLinkModalVisible(true)}
        onOpenSystemMemePicker={() => setMemeSearchModalVisible(true)}
        onSubmitSuggestion={handleSubmitSuggestion}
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
