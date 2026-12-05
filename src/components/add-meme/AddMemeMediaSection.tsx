import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  ScrollView,
  Platform,
  StyleSheet,
} from 'react-native';
import {
  UploadCloud,
  Image as ImageIcon,
  Film,
  Camera,
  Trash2,
  RefreshCw,
  X,
  Link2,
  Smartphone,
  Plus,
  Layers,
} from 'lucide-react-native';
import {
  CartoonCard,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { VideoPreviewPlayer } from '../VideoPreviewPlayer';

export interface SelectedMedia {
  uri: string;
  mediaType: 'image' | 'video';
  fileName?: string | null;
  mimeType?: string | null;
  duration?: number | null;
  width?: number;
  fileSize?: number;
}

export type MediaSourceMode = 'device' | 'url';

interface AddMemeMediaSectionProps {
  mediaMode: MediaSourceMode;
  onSelectMode: (mode: MediaSourceMode) => void;
  selectedMedia: SelectedMedia | null;
  selectedMediaList?: SelectedMedia[];
  onClearSelectedMedia: () => void;
  onRemoveMediaAt?: (index: number) => void;
  onPickFromLibrary: (filterType?: 'images' | 'videos', append?: boolean) => void;
  onCaptureCamera: () => void;
  mediaUrl: string;
  onChangeMediaUrl: (val: string) => void;
  onClearMediaUrl: () => void;
  urlMediaType: 'image' | 'video';
  onSelectUrlMediaType: (type: 'image' | 'video') => void;
  isVideoPaused?: boolean;
}

const formatDuration = (ms?: number | null) => {
  if (!ms) return '';
  const totalSeconds = Math.round(ms > 1000 ? ms / 1000 : ms);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const AddMemeMediaSection: React.FC<AddMemeMediaSectionProps> = ({
  mediaMode,
  onSelectMode,
  selectedMedia,
  selectedMediaList = [],
  onClearSelectedMedia,
  onRemoveMediaAt,
  onPickFromLibrary,
  onCaptureCamera,
  mediaUrl,
  onChangeMediaUrl,
  onClearMediaUrl,
  urlMediaType,
  onSelectUrlMediaType,
  isVideoPaused = false,
}) => {
  const mediaItemsList =
    selectedMediaList.length > 0
      ? selectedMediaList
      : selectedMedia
      ? [selectedMedia]
      : [];
  const primaryMedia = mediaItemsList[0] || null;
  const isCarousel = mediaItemsList.length > 1;

  return (
    <View style={styles.sectionBlock}>
      <Text style={styles.fieldLabel}>
        Fotoğraf / Video Yükle veya URL Ekle *
      </Text>

      {/* Source Mode Switcher: Device Upload OR URL */}
      <View style={styles.modeSwitchRow}>
        <Pressable
          onPress={() => onSelectMode('device')}
          style={[
            styles.modeSwitchTab,
            mediaMode === 'device' && {
              backgroundColor: CARTOON_COLORS.yellow,
            },
          ]}
        >
          <CartoonCornerGloss size="sm" top={2.5} left={4} />
          <Smartphone size={17} color="#000000" strokeWidth={2.5} />
          <Text style={styles.modeSwitchText}>Cihazdan Yükle</Text>
        </Pressable>

        <Text style={styles.orBadgeText}>VEYA</Text>

        <Pressable
          onPress={() => onSelectMode('url')}
          style={[
            styles.modeSwitchTab,
            mediaMode === 'url' && {
              backgroundColor: CARTOON_COLORS.cyan,
            },
          ]}
        >
          <CartoonCornerGloss size="sm" top={2.5} left={4} />
          <Link2 size={17} color="#000000" strokeWidth={2.5} />
          <Text style={styles.modeSwitchText}>URL Ekle</Text>
        </Pressable>
      </View>

      {mediaMode === 'device' ? (
        primaryMedia ? (
          <CartoonCard
            borderRadius={22}
            shadowOffset={5}
            contentStyle={styles.mediaPreviewCard}
          >
            {primaryMedia.mediaType === 'video' ? (
              <VideoPreviewPlayer
                uri={primaryMedia.uri}
                height={220}
                paused={isVideoPaused}
              />
            ) : (
              <View style={styles.previewImageContainer}>
                <Image
                  source={{ uri: primaryMedia.uri }}
                  style={styles.previewImage}
                  resizeMode="cover"
                />
              </View>
            )}

            {/* Top Media Type Badge */}
            <View
              style={[
                styles.mediaTypeSticker,
                {
                  backgroundColor: isCarousel
                    ? CARTOON_COLORS.green
                    : primaryMedia.mediaType === 'video'
                    ? CARTOON_COLORS.cyan
                    : CARTOON_COLORS.yellow,
                },
              ]}
            >
              {isCarousel ? (
                <Layers size={14} color="#000000" strokeWidth={2.5} />
              ) : primaryMedia.mediaType === 'video' ? (
                <Film size={14} color="#000000" strokeWidth={2.5} />
              ) : (
                <ImageIcon size={14} color="#000000" strokeWidth={2.5} />
              )}
              <Text style={styles.mediaTypeStickerText}>
                {isCarousel
                  ? `KAYDIRMALI (${mediaItemsList.length})`
                  : primaryMedia.mediaType === 'video'
                  ? `VİDEO ${formatDuration(primaryMedia.duration)}`.trim()
                  : 'FOTOĞRAF'}
              </Text>
            </View>

            {/* Carousel Slide Strip (for 1+ media, lets user add up to 10 or remove individual items) */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.slideStripScroll}
              contentContainerStyle={styles.slideStripContent}
            >
              {mediaItemsList.map((item, idx) => (
                <View key={`${item.uri}-${idx}`} style={styles.slideThumbWrap}>
                  {item.mediaType === 'video' ? (
                    <View style={[styles.slideThumbImg, styles.slideVideoThumb]}>
                      <Film size={18} color="#FFFFFF" strokeWidth={2.4} />
                    </View>
                  ) : (
                    <Image
                      source={{ uri: item.uri }}
                      style={styles.slideThumbImg}
                      resizeMode="cover"
                    />
                  )}
                  <View style={styles.slideIndexBadge}>
                    <Text style={styles.slideIndexText}>{idx + 1}</Text>
                  </View>
                  {onRemoveMediaAt && (
                    <Pressable
                      onPress={() => onRemoveMediaAt(idx)}
                      style={styles.slideRemoveBtn}
                      hitSlop={4}
                    >
                      <X size={11} color="#FFFFFF" strokeWidth={3} />
                    </Pressable>
                  )}
                </View>
              ))}

              {mediaItemsList.length < 10 && (
                <Pressable
                  onPress={() => onPickFromLibrary(undefined, true)}
                  style={styles.addSlideTile}
                >
                  <Plus size={18} color="#000000" strokeWidth={3} />
                  <Text style={styles.addSlideText}>Ekle</Text>
                </Pressable>
              )}
            </ScrollView>

            {/* Bottom Action Strip inside Preview Card */}
            <View style={styles.previewFooterBar}>
              <Text style={styles.fileNameText} numberOfLines={1}>
                {isCarousel
                  ? `${mediaItemsList.length} medya seçildi`
                  : primaryMedia.fileName || 'Medya seçildi'}
              </Text>

              <View style={styles.previewActionBtns}>
                <Pressable
                  onPress={() => onPickFromLibrary(undefined, false)}
                  style={[
                    styles.miniActionBtn,
                    { backgroundColor: CARTOON_COLORS.pastelYellow },
                  ]}
                >
                  <RefreshCw size={15} color="#000000" strokeWidth={2.5} />
                  <Text style={styles.miniActionText}>Değiştir</Text>
                </Pressable>

                <Pressable
                  onPress={onClearSelectedMedia}
                  style={[
                    styles.miniActionBtn,
                    { backgroundColor: CARTOON_COLORS.pastelPink },
                  ]}
                >
                  <Trash2 size={15} color="#000000" strokeWidth={2.5} />
                </Pressable>
              </View>
            </View>
          </CartoonCard>
        ) : (
          <CartoonCard
            borderRadius={22}
            shadowOffset={5}
            bgColor="#FFFFFF"
            contentStyle={styles.dropzoneCard}
          >
            <Pressable
              onPress={() => onPickFromLibrary()}
              style={styles.dropzoneMainTouch}
            >
              <View style={styles.uploadIconCircle}>
                <UploadCloud size={34} color="#000000" strokeWidth={2.5} />
              </View>
              <Text style={styles.dropzoneTitle}>
                Cihazdan Fotoğraf veya Video Seç
              </Text>
              <Text style={styles.dropzoneSubtitle}>
                Galerinden komik bir fotoğraf ya da video yükle
              </Text>
            </Pressable>

            {/* Quick Media Picker Buttons */}
            <View style={styles.pickerButtonsRow}>
              <Pressable
                onPress={() => onPickFromLibrary('images')}
                style={[
                  styles.pickerPillBtn,
                  { backgroundColor: CARTOON_COLORS.pastelYellow },
                ]}
              >
                <ImageIcon size={17} color="#000000" strokeWidth={2.5} />
                <Text style={styles.pickerPillText}>Fotoğraf</Text>
              </Pressable>

              <Pressable
                onPress={() => onPickFromLibrary('videos')}
                style={[
                  styles.pickerPillBtn,
                  { backgroundColor: CARTOON_COLORS.pastelBlue },
                ]}
              >
                <Film size={17} color="#000000" strokeWidth={2.5} />
                <Text style={styles.pickerPillText}>Video</Text>
              </Pressable>

              {Platform.OS !== 'web' && (
                <Pressable
                  onPress={onCaptureCamera}
                  style={[
                    styles.pickerPillBtn,
                    { backgroundColor: CARTOON_COLORS.pastelGreen },
                  ]}
                >
                  <Camera size={17} color="#000000" strokeWidth={2.5} />
                  <Text style={styles.pickerPillText}>Kamera</Text>
                </Pressable>
              )}
            </View>
          </CartoonCard>
        )
      ) : (
        /* URL Input & Live Preview Card */
        <CartoonCard
          borderRadius={22}
          shadowOffset={5}
          bgColor="#FFFFFF"
          contentStyle={styles.urlModeCard}
        >
          <View style={styles.urlTypeToggleRow}>
            <Pressable
              onPress={() => onSelectUrlMediaType('image')}
              style={[
                styles.urlTypeChip,
                urlMediaType === 'image' && {
                  backgroundColor: CARTOON_COLORS.pastelYellow,
                },
              ]}
            >
              <ImageIcon size={15} color="#000000" strokeWidth={2.5} />
              <Text style={styles.urlTypeChipText}>Fotoğraf URL</Text>
            </Pressable>

            <Pressable
              onPress={() => onSelectUrlMediaType('video')}
              style={[
                styles.urlTypeChip,
                urlMediaType === 'video' && {
                  backgroundColor: CARTOON_COLORS.pastelBlue,
                },
              ]}
            >
              <Film size={15} color="#000000" strokeWidth={2.5} />
              <Text style={styles.urlTypeChipText}>Video URL</Text>
            </Pressable>
          </View>

          <View style={styles.inputBoxWrapper}>
            <View style={styles.inputShadow} pointerEvents="none" />
            <View style={styles.tagInputSurface}>
              <Link2
                size={18}
                color="#000000"
                strokeWidth={2.5}
                style={{ marginRight: 8 }}
              />
              <TextInput
                style={styles.tagFieldInput}
                placeholder={
                  urlMediaType === 'video'
                    ? 'YouTube linki veya .mp4 video URL’si'
                    : 'https://.../meme-gorsel.jpg'
                }
                placeholderTextColor="#888888"
                value={mediaUrl}
                onChangeText={onChangeMediaUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              {mediaUrl.length > 0 && (
                <Pressable onPress={onClearMediaUrl} style={styles.removeTagBtn}>
                  <X size={13} color="#000000" strokeWidth={3} />
                </Pressable>
              )}
            </View>
          </View>

          {/^https?:\/\/.+/i.test(mediaUrl.trim()) && (
            <View style={styles.urlPreviewBox}>
              {urlMediaType === 'video' ? (
                <VideoPreviewPlayer
                  uri={mediaUrl.trim()}
                  height={175}
                  paused={isVideoPaused}
                />
              ) : (
                <Image
                  source={{ uri: mediaUrl.trim() }}
                  style={styles.urlPreviewImage}
                  resizeMode="cover"
                />
              )}
            </View>
          )}
        </CartoonCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionBlock: {
    width: '100%',
    maxWidth: 360,
    marginBottom: 14,
  },
  fieldLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 15,
    color: '#000000',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  modeSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  modeSwitchTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
  },
  modeSwitchText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  orBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#475569',
    paddingHorizontal: 2,
  },
  dropzoneCard: {
    paddingVertical: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  dropzoneMainTouch: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 8,
  },
  uploadIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 3,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  dropzoneTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
    textAlign: 'center',
  },
  dropzoneSubtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#555555',
    textAlign: 'center',
    marginTop: 3,
    marginBottom: 12,
  },
  pickerButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    paddingTop: 8,
    borderTopWidth: 2,
    borderTopColor: '#F1F5F9',
  },
  pickerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#000000',
  },
  pickerPillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  mediaPreviewCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
  },
  previewImageContainer: {
    width: '100%',
    height: 215,
    position: 'relative',
    backgroundColor: '#0F172A',
  },
  previewImage: {
    width: '100%',
    height: 215,
  },
  mediaTypeSticker: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#000000',
  },
  mediaTypeStickerText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
  },
  previewFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 2,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  slideStripScroll: {
    backgroundColor: '#F8FAFC',
    borderTopWidth: 2.5,
    borderTopColor: '#000000',
    flexGrow: 0,
  },
  slideStripContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  slideThumbWrap: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#0F172A',
  },
  slideThumbImg: {
    width: '100%',
    height: '100%',
  },
  slideVideoThumb: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E293B',
  },
  slideIndexBadge: {
    position: 'absolute',
    bottom: 2,
    left: 2,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 1.2,
    borderColor: '#000000',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  slideIndexText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 9,
    color: '#000000',
  },
  slideRemoveBtn: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    borderWidth: 1.2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSlideTile: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#000000',
    backgroundColor: CARTOON_COLORS.pastelYellow,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addSlideText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
  fileNameText: {
    flex: 1,
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#000000',
  },
  previewActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
  },
  miniActionText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  urlModeCard: {
    padding: 14,
    backgroundColor: '#FFFFFF',
  },
  urlTypeToggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  urlTypeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#F8FAFC',
  },
  urlTypeChipText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  inputBoxWrapper: {
    position: 'relative',
    marginBottom: 4,
  },
  inputShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    borderRadius: 18,
    backgroundColor: '#000000',
    zIndex: 1,
  },
  tagInputSurface: {
    position: 'relative',
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    paddingHorizontal: 12,
    height: 50,
  },
  tagFieldInput: {
    flex: 1,
    ...CARTOON_FONTS.semiBold,
    backgroundColor: '#FFFFFF',
    fontSize: 15,
    color: '#000000',
    paddingVertical: 6,
  },
  removeTagBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  urlPreviewBox: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#000000',
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  urlPreviewImage: {
    width: '100%',
    height: 175,
  },
});
