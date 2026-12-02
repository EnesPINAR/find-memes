import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Share,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useIsFocused } from '@react-navigation/native';
import {
  ArrowLeft,
  Search,
  Plus,
  X,
  Check,
  CheckCircle2,
  Clock,
  ThumbsUp,
  MessageSquare,
  Award,
  Share2,
  Image as ImageIcon,
  Film,
  Send,
  Link2,
  Maximize2,
  Trash2,
} from 'lucide-react-native';
import {
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { VideoPreviewPlayer, extractYouTubeVideoId } from '../VideoPreviewPlayer';
import { MemeRequestItem, MemeSuggestion } from '../../types/memeRequest';

function isVideoUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return Boolean(
    extractYouTubeVideoId(trimmed) ||
      /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(trimmed),
  );
}

interface DetectiveDetailOverlayProps {
  asScreen?: boolean;
  request: MemeRequestItem;
  pinnedSuggestion: MemeSuggestion | null;
  otherSuggestions: MemeSuggestion[];
  isOwnerOfSelected: boolean;
  isAdmin: boolean;
  insetTop: number;
  insetBottom: number;
  newSugComment: string;
  onChangeNewSugComment: (val: string) => void;
  newSugMemeUrl: string;
  newSugMemeTitle: string;
  onChangeNewSugMemeTitle: (val: string) => void;
  newSugMediaType?: 'image' | 'video';
  onClearSelectedMeme: () => void;
  isSubmittingSug: boolean;
  onClose: () => void;
  onUnmarkCorrect: () => void;
  onMarkAsCorrect: (suggestion: MemeSuggestion) => void;
  onToggleUpvote: (suggestionId: string) => void;
  onOpenLightbox: (image: { url: string; title?: string }) => void;
  onAddAsMeme?: (
    mediaUrl: string,
    requestId?: string,
    suggestionId?: string,
    pendingMemeId?: string
  ) => void;
  canAdminAddToSystem?: boolean;
  onDeleteRequest?: () => void;
  isDeletingRequest?: boolean;
  onPickFromDevice: () => void;
  onOpenLinkModal: () => void;
  onOpenSystemMemePicker: () => void;
  onSubmitSuggestion: () => void;
}

export const DetectiveDetailOverlay: React.FC<DetectiveDetailOverlayProps> = ({
  asScreen = false,
  request,
  pinnedSuggestion,
  otherSuggestions,
  isOwnerOfSelected,
  isAdmin,
  insetTop,
  insetBottom,
  newSugComment,
  onChangeNewSugComment,
  newSugMemeUrl,
  newSugMemeTitle,
  onChangeNewSugMemeTitle,
  newSugMediaType,
  onClearSelectedMeme,
  isSubmittingSug,
  onClose,
  onUnmarkCorrect,
  onMarkAsCorrect,
  onToggleUpvote,
  onOpenLightbox,
  onAddAsMeme,
  canAdminAddToSystem = false,
  onDeleteRequest,
  isDeletingRequest = false,
  onPickFromDevice,
  onOpenLinkModal,
  onOpenSystemMemePicker,
  onSubmitSuggestion,
}) => {
  const isFocused = useIsFocused();
  const isSelectedVideo = newSugMediaType === 'video' || isVideoUrl(newSugMemeUrl);
  const content = (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.modalContainer}
    >
        {/* Modal Header */}
        <View style={[styles.modalHeader, { paddingTop: Math.max(insetTop + 8, 20) }]}>
          <Pressable onPress={onClose} style={styles.backBtn}>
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
                message: `Meme'ini Bul'da bu kayıp meme aranıyor: "${request.title}" - Biliyorsan sen de öneride bulun!`,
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
                  <View
                    style={[
                      styles.avatarBubble,
                      { backgroundColor: request.userAvatarBg || CARTOON_COLORS.yellow },
                    ]}
                  >
                    <Text style={{ fontSize: 22 }}>{request.userAvatar || '🐹'}</Text>
                  </View>
                  <View>
                    <Text style={styles.reqUserName}>{request.userName}</Text>
                    <Text style={styles.reqTime}>Talebi açtı • {request.createdAt}</Text>
                  </View>
                </View>

                {request.status === 'SOLVED' ? (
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

              <Text style={styles.detailTitle}>{request.title}</Text>
              <Text style={styles.detailDescription}>{request.description}</Text>

              {isOwnerOfSelected && onDeleteRequest && (
                <View style={styles.ownerDeleteRow}>
                  <Pressable
                    onPress={() => {
                      if (!isDeletingRequest) {
                        onDeleteRequest();
                      }
                    }}
                    disabled={isDeletingRequest}
                    style={({ pressed }) => [
                      styles.ownerDeleteBtn,
                      pressed && { opacity: 0.8 },
                      isDeletingRequest && { opacity: 0.6 },
                    ]}
                  >
                    <Trash2 size={14} color="#DC2626" strokeWidth={2.8} />
                    <Text style={styles.ownerDeleteBtnText}>
                      {isDeletingRequest ? 'Siliniyor...' : 'Gönderiyi Sil'}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {/* PINNED SECTION: DOĞRU MEME (IF MARKED AS CORRECT) */}
          {pinnedSuggestion && (
            <View style={styles.pinnedSectionWrapper}>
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
                    <Pressable onPress={onUnmarkCorrect} style={styles.unmarkBtn}>
                      <X size={12} color="#DC2626" strokeWidth={3} />
                      <Text style={styles.unmarkBtnText}>İşareti Kaldır</Text>
                    </Pressable>
                  )}
                </View>

                {/* Pinned Meme Media */}
                {isVideoUrl(pinnedSuggestion.memeUrl) ? (
                  <View style={styles.pinnedImageWrapper}>
                    <VideoPreviewPlayer
                      uri={pinnedSuggestion.memeUrl}
                      height={220}
                      paused={!isFocused}
                    />
                  </View>
                ) : (
                  <Pressable
                    style={styles.pinnedImageWrapper}
                    onPress={() =>
                      onOpenLightbox({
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
                )}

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
                    <View
                      style={[
                        styles.sugMiniAvatarBubble,
                        { backgroundColor: pinnedSuggestion.userAvatarBg || CARTOON_COLORS.yellow },
                      ]}
                    >
                      <Text style={{ fontSize: 13 }}>{pinnedSuggestion.userAvatar || '🐹'}</Text>
                    </View>
                    <Text style={styles.suggesterMiniName}>
                      {pinnedSuggestion.userName} buldu!
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => onToggleUpvote(pinnedSuggestion.id)}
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

                {(() => {
                  const pinnedStatus =
                    pinnedSuggestion.addedMemeStatus ||
                    (pinnedSuggestion.addedToSystem || request.addedToSystem
                      ? 'APPROVED'
                      : 'NONE');
                  if (pinnedStatus === 'APPROVED') {
                    return (
                      <View style={styles.addedToSystemBanner}>
                        <CheckCircle2 size={16} color="#000000" strokeWidth={2.8} />
                        <Text style={styles.addedToSystemBannerText}>
                          Bu meme sisteme eklendi
                        </Text>
                      </View>
                    );
                  }
                  if (pinnedStatus === 'PENDING') {
                    const pendingMemeId = pinnedSuggestion.addedMemeId || request.addedMemeId;
                    if (canAdminAddToSystem && onAddAsMeme && pinnedSuggestion.memeUrl) {
                      return (
                        <CartoonButton
                          label="Sisteme Ekle"
                          onPress={() =>
                            onAddAsMeme(
                              pinnedSuggestion.memeUrl,
                              request.id,
                              pinnedSuggestion.id,
                              pendingMemeId
                            )
                          }
                          bgColor={CARTOON_COLORS.green}
                          icon={<Plus size={16} color="#000000" strokeWidth={3} />}
                          borderRadius={14}
                          shadowSize={2.5}
                          style={styles.addAsMemeBtn}
                          faceStyle={styles.addAsMemeBtnFace}
                        />
                      );
                    }
                    return (
                      <View
                        style={[
                          styles.addedToSystemBanner,
                          { backgroundColor: '#FEF08A' },
                        ]}
                      >
                        <Clock size={16} color="#000000" strokeWidth={2.8} />
                        <Text style={styles.addedToSystemBannerText}>
                          Sisteme eklenmek için onay bekleniyor
                        </Text>
                      </View>
                    );
                  }
                  if ((!isAdmin || canAdminAddToSystem) && onAddAsMeme && pinnedSuggestion.memeUrl) {
                    return (
                      <CartoonButton
                        label={canAdminAddToSystem ? 'Sisteme Ekle' : 'Meme Olarak Ekle'}
                        onPress={() =>
                          onAddAsMeme(
                            pinnedSuggestion.memeUrl,
                            request.id,
                            pinnedSuggestion.id
                          )
                        }
                        bgColor={canAdminAddToSystem ? CARTOON_COLORS.green : CARTOON_COLORS.yellow}
                        icon={<Plus size={16} color="#000000" strokeWidth={3} />}
                        borderRadius={14}
                        shadowSize={2.5}
                        style={styles.addAsMemeBtn}
                        faceStyle={styles.addAsMemeBtnFace}
                      />
                    );
                  }
                  return null;
                })()}
              </View>
            </View>
          )}

          {/* OTHER SUGGESTIONS / ALL COMMUNITY REPLIES */}
          <View style={styles.suggestionsHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <MessageSquare size={18} color="#000000" strokeWidth={2.6} />
              <Text style={styles.suggestionsHeaderTitle}>
                {pinnedSuggestion ? 'Diğer Topluluk Önerileri' : 'Topluluk Önerileri'} (
                {otherSuggestions.length})
              </Text>
            </View>
            {request.status === 'OPEN' && isOwnerOfSelected && (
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
                      <View
                        style={[
                          styles.sugAvatarBubble,
                          { backgroundColor: sug.userAvatarBg || CARTOON_COLORS.yellow },
                        ]}
                      >
                        <Text style={{ fontSize: 18 }}>{sug.userAvatar || '🐹'}</Text>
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
                        onPress={() => onToggleUpvote(sug.id)}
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

                    {/* Meme Media */}
                    {sug.memeUrl ? (
                      isVideoUrl(sug.memeUrl) ? (
                        <View style={styles.sugImageWrapper}>
                          <VideoPreviewPlayer
                            uri={sug.memeUrl}
                            height={195}
                            paused={!isFocused}
                          />
                        </View>
                      ) : (
                        <Pressable
                          style={styles.sugImageWrapper}
                          onPress={() =>
                            onOpenLightbox({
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
                      )
                    ) : null}

                    {/* Title & Comment */}
                    {sug.memeTitle && (
                      <Text style={styles.sugMemeTitle}>{sug.memeTitle}</Text>
                    )}
                    {sug.comment && (
                      <Text style={styles.sugCommentText}>{sug.comment}</Text>
                    )}

                    {/* MARK AS CORRECT BUTTON (ONLY FOR POST OWNER) */}
                    {isOwnerOfSelected && (
                      <View style={styles.markAsCorrectBar}>
                        <Pressable
                          onPress={() => onMarkAsCorrect(sug)}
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

        {/* BOTTOM SUGGESTION INPUT BAR */}
        <View style={[styles.bottomSugBar, { paddingBottom: Math.max(insetBottom + 8, 16) }]}>
          {newSugMemeUrl.length > 0 && (
            <View style={styles.selectedMemeBox}>
              {isSelectedVideo ? (
                <View
                  style={[
                    styles.selectedMemeThumb,
                    {
                      backgroundColor: '#0F172A',
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                  ]}
                >
                  <Film size={22} color={CARTOON_COLORS.yellow} strokeWidth={2.5} />
                </View>
              ) : (
                <Image source={{ uri: newSugMemeUrl }} style={styles.selectedMemeThumb} />
              )}
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                  <CheckCircle2 size={12} color="#16A34A" strokeWidth={3} />
                  <Text style={styles.selectedMemeBadgeLabel}>
                    {isSelectedVideo ? 'Video Eklendi' : 'Görsel Eklendi'}
                  </Text>
                </View>
                <TextInput
                  value={newSugMemeTitle}
                  onChangeText={onChangeNewSugMemeTitle}
                  placeholder="Başlık ekle (isteğe bağlı)..."
                  placeholderTextColor="#94A3B8"
                  style={styles.selectedMemeTitleInput}
                  maxLength={60}
                />
              </View>
              <Pressable
                onPress={onClearSelectedMeme}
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
              onPress={onPickFromDevice}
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
              onPress={onOpenLinkModal}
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
              onPress={onOpenSystemMemePicker}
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
                onChangeText={onChangeNewSugComment}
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
              onPress={onSubmitSuggestion}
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
  );

  if (asScreen) return content;

  return <View style={styles.detailScreenOverlay}>{content}</View>;
};

const styles = StyleSheet.create({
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
  ownerDeleteRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  ownerDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    borderWidth: 2,
    borderColor: '#DC2626',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ownerDeleteBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#DC2626',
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
  addedToSystemBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    backgroundColor: CARTOON_COLORS.pastelGreen,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  addedToSystemBannerText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  suggesterMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sugMiniAvatarBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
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
    ...CARTOON_FONTS.bold,
    fontSize: 10,
    color: '#15803D',
  },
  selectedMemeTitleInput: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#000000',
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  removeMemeBtn: {
    padding: 4,
  },
  bottomInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
});
