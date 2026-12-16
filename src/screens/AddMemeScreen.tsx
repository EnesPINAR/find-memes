import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  useWindowDimensions,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { ArrowLeft, UploadCloud, AlertCircle } from 'lucide-react-native';
import { ColorfulTitle } from '../components/ColorfulTitle';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import {
  CartoonButton,
  CartoonCornerGloss,
  RoughCornerAccent,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import {
  AddMemeMediaSection,
  MediaSourceMode,
  SelectedMedia,
} from '../components/add-meme/AddMemeMediaSection';
import { AddMemeTagsSection } from '../components/add-meme/AddMemeTagsSection';
import { MemeItem } from '../types/meme';
import { adminApi, memesApi, resolveMediaUrl } from '../services/api';
import { extractYouTubeVideoId } from '../components/VideoPreviewPlayer';

interface AddMemeScreenProps {
  onBack: () => void;
  onAddMeme: (meme: MemeItem) => void;
  onTabPress: (tab: TabType) => void;
  defaultTag?: string;
  initialMediaUrl?: string;
  detectiveRequestId?: string;
  detectiveSuggestionId?: string;
  pendingMemeId?: string;
  isAdmin?: boolean;
  currentUserNickname?: string;
}

const MAX_VIDEO_DURATION_SECONDS = 60;
const MAX_VIDEO_SIZE_MB = 25;
const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

export const AddMemeScreen: React.FC<AddMemeScreenProps> = ({
  onBack,
  onAddMeme,
  onTabPress,
  defaultTag = '',
  initialMediaUrl = '',
  detectiveRequestId,
  detectiveSuggestionId,
  pendingMemeId,
  isAdmin = false,
  currentUserNickname = 'kullanici',
}) => {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { width: windowWidth } = useWindowDimensions();
  const topInset =
    Platform.OS === 'web' && windowWidth > 500 ? 48 : Math.max(insets.top, 20);

  const [mediaMode, setMediaMode] = useState<MediaSourceMode>(
    initialMediaUrl ? 'url' : 'device'
  );
  const [selectedMediaList, setSelectedMediaList] = useState<SelectedMedia[]>([]);
  const selectedMedia = selectedMediaList[0] || null;
  const [mediaUrl, setMediaUrl] = useState(initialMediaUrl || '');
  const [urlMediaType, setUrlMediaType] = useState<'image' | 'video'>(() => {
    const trimmed = (initialMediaUrl || '').trim();
    return extractYouTubeVideoId(trimmed) ||
      /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(trimmed)
      ? 'video'
      : 'image';
  });

  const [title, setTitle] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [addedTags, setAddedTags] = useState<string[]>(() => {
    const cleanDefault = defaultTag.replace(/^#+/, '').trim();
    return cleanDefault ? [cleanDefault] : [];
  });

  useEffect(() => {
    if (initialMediaUrl) {
      const trimmed = initialMediaUrl.trim();
      setMediaMode('url');
      setMediaUrl(initialMediaUrl);
      setUrlMediaType(
        extractYouTubeVideoId(trimmed) ||
          /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(trimmed)
          ? 'video'
          : 'image'
      );
      setSelectedMediaList([]);
      setTitle('');
      setAddedTags([]);
      setTagInput('');
    }
  }, [initialMediaUrl]);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isVideoPaused = !isFocused || isSubmitting;
  const [loadingDots, setLoadingDots] = useState('.');
  const uploadPulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isSubmitting) {
      uploadPulseAnim.setValue(1);
      setLoadingDots('.');
      return;
    }

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(uploadPulseAnim, {
          toValue: 0.72,
          duration: 550,
          useNativeDriver: true,
        }),
        Animated.timing(uploadPulseAnim, {
          toValue: 1,
          duration: 550,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    const dotsTimer = setInterval(() => {
      setLoadingDots((prev) => (prev === '.' ? '..' : prev === '..' ? '...' : '.'));
    }, 400);

    return () => {
      pulseLoop.stop();
      clearInterval(dotsTimer);
    };
  }, [isSubmitting, uploadPulseAnim]);

  useEffect(() => {
    const cleanDefault = defaultTag.replace(/^#+/, '').trim();
    if (cleanDefault) {
      setAddedTags((prev) =>
        prev.some((t) => t.toLowerCase() === cleanDefault.toLowerCase())
          ? prev
          : [cleanDefault, ...prev]
      );
    }
  }, [defaultTag]);

  const showValidationError = (msg: string) => {
    setErrorMessage(msg);
    if (Platform.OS !== 'web') {
      Alert.alert('Eksik Bilgi', msg);
    }
  };

  const addTagToState = (rawTag: string) => {
    const candidates = rawTag
      .split(',')
      .map((part) => part.replace(/#/g, '').trim())
      .filter(Boolean);

    if (candidates.length === 0) return;

    setAddedTags((prev) => {
      const next = [...prev];
      for (const candidate of candidates) {
        const exists = next.some(
          (existing) => existing.toLowerCase() === candidate.toLowerCase()
        );
        if (!exists) {
          next.push(candidate);
        }
      }
      return next;
    });
    setErrorMessage(null);
  };

  const handleAddTagFromInput = () => {
    if (!tagInput.trim()) return;
    addTagToState(tagInput);
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setAddedTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleUrlChange = (val: string) => {
    setMediaUrl(val);
    setErrorMessage(null);
    const trimmed = val.trim();
    if (
      extractYouTubeVideoId(trimmed) ||
      /\.(mp4|mov|webm|mkv|avi)(\?.*)?$/i.test(trimmed)
    ) {
      setUrlMediaType('video');
    }
  };

  const handlePickFromLibrary = async (
    filterType?: 'images' | 'videos',
    append = false
  ) => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        showValidationError(
          'Fotoğraf veya video yükleyebilmek için galeri erişim izni vermeniz gerekiyor.'
        );
        return;
      }

      const mediaTypes: ImagePicker.MediaType[] = filterType
        ? [filterType]
        : ['images', 'videos'];

      const remainingSlots = append
        ? Math.max(1, 10 - selectedMediaList.length)
        : 10;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes,
        allowsEditing: false,
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.9,
        videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const picked: SelectedMedia[] = [];
        for (const asset of result.assets) {
          const isVideo =
            asset.type === 'video' ||
            (asset.mimeType && asset.mimeType.startsWith('video/')) ||
            /\.(mp4|mov|webm|mkv|avi)$/i.test(asset.uri);

          if (isVideo) {
            const durationSec =
              asset.duration != null
                ? asset.duration > 1000
                  ? asset.duration / 1000
                  : asset.duration
                : 0;
            if (durationSec > MAX_VIDEO_DURATION_SECONDS) {
              showValidationError(
                `Video süresi en fazla ${MAX_VIDEO_DURATION_SECONDS} saniye olabilir.`
              );
              return;
            }
            if (asset.fileSize && asset.fileSize > MAX_VIDEO_SIZE_BYTES) {
              showValidationError(
                `Video boyutu en fazla ${MAX_VIDEO_SIZE_MB} MB olabilir.`
              );
              return;
            }
          }

          picked.push({
            uri: asset.uri,
            mediaType: isVideo ? 'video' : 'image',
            fileName: asset.fileName || (isVideo ? 'meme-video.mp4' : 'meme-foto.jpg'),
            mimeType: asset.mimeType ?? null,
            duration: asset.duration,
            width: asset.width,
            fileSize: asset.fileSize,
          });
        }

        setSelectedMediaList((prev) =>
          append ? [...prev, ...picked].slice(0, 10) : picked.slice(0, 10)
        );
        setErrorMessage(null);
      }
    } catch {
      showValidationError('Medya seçilirken bir sorun oluştu.');
    }
  };

  const handleCaptureCamera = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        showValidationError(
          'Fotoğraf veya video çekebilmek için kamera izni vermeniz gerekiyor.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images', 'videos'],
        quality: 0.9,
        videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
        videoMaxDuration: MAX_VIDEO_DURATION_SECONDS,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const isVideo = asset.type === 'video';
        if (isVideo) {
          const durationSec =
            asset.duration != null
              ? asset.duration > 1000
                ? asset.duration / 1000
                : asset.duration
              : 0;
          if (durationSec > MAX_VIDEO_DURATION_SECONDS) {
            showValidationError(
              `Video süresi en fazla ${MAX_VIDEO_DURATION_SECONDS} saniye olabilir.`
            );
            return;
          }
          if (asset.fileSize && asset.fileSize > MAX_VIDEO_SIZE_BYTES) {
            showValidationError(
              `Video boyutu en fazla ${MAX_VIDEO_SIZE_MB} MB olabilir.`
            );
            return;
          }
        }
        setSelectedMediaList((prev) => [
          ...prev,
          {
            uri: asset.uri,
            mediaType: (isVideo ? 'video' : 'image') as 'image' | 'video',
            fileName: asset.fileName || (isVideo ? 'kamera-video.mp4' : 'kamera-foto.jpg'),
            mimeType: asset.mimeType ?? null,
            duration: asset.duration,
            width: asset.width,
            fileSize: asset.fileSize,
          },
        ].slice(0, 10));
        setErrorMessage(null);
      }
    } catch {
      showValidationError('Kamera bu cihazda veya tarayıcıda kullanılamıyor.');
    }
  };

  const handleAppendTag = (tagToAdd: string) => {
    addTagToState(tagToAdd);
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const hasDeviceMedia = mediaMode === 'device' && selectedMedia !== null;
    const trimmedUrl = mediaUrl.trim();
    const hasUrlMedia = mediaMode === 'url' && trimmedUrl.length > 0;

    const effectiveMedia: { uri: string; mediaType: 'image' | 'video' } | null =
      hasDeviceMedia && selectedMedia
        ? { uri: selectedMedia.uri, mediaType: selectedMedia.mediaType }
        : hasUrlMedia
        ? { uri: trimmedUrl, mediaType: urlMediaType }
        : selectedMedia
        ? { uri: selectedMedia.uri, mediaType: selectedMedia.mediaType }
        : trimmedUrl.length > 0
        ? { uri: trimmedUrl, mediaType: urlMediaType }
        : null;

    if (!effectiveMedia) {
      showValidationError(
        'Lütfen cihazdan bir fotoğraf/video yükleyin VEYA geçerli bir medya URL’si girin.'
      );
      return;
    }

    if (
      effectiveMedia.uri === trimmedUrl &&
      !/^https?:\/\/.+/i.test(trimmedUrl)
    ) {
      showValidationError(
        'Lütfen http:// veya https:// ile başlayan geçerli bir medya URL’si girin.'
      );
      return;
    }

    if (!title.trim()) {
      showValidationError('Lütfen meme için bir başlık girin.');
      return;
    }

    const pendingInputTag = tagInput.replace(/#/g, '').trim();
    const finalTags = [...addedTags];
    if (
      pendingInputTag &&
      !finalTags.some((t) => t.toLowerCase() === pendingInputTag.toLowerCase())
    ) {
      finalTags.push(pendingInputTag);
    }

    if (finalTags.length === 0) {
      showValidationError('Lütfen en az bir etiket ekleyin.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    const cleanTitle = title.trim();
    let createdMemeId = '';
    let resolvedImageUrl = effectiveMedia.uri;

    try {
      let res: any = null;
      if (isAdmin && pendingMemeId) {
        await adminApi.approvePendingMeme(pendingMemeId, {
          title: cleanTitle,
          tags: finalTags,
        });
        createdMemeId = pendingMemeId;
      } else if (hasDeviceMedia && selectedMediaList.length > 0) {
        const formData = new FormData();
        for (let idx = 0; idx < selectedMediaList.length; idx++) {
          const item = selectedMediaList[idx];
          let uploadUri = item.uri;
          let fileName =
            item.fileName ||
            `meme-${Date.now()}-${idx}.${item.mediaType === 'video' ? 'mp4' : 'jpg'}`;
          let mimeType =
            item.mimeType ||
            (item.mediaType === 'video' ? 'video/mp4' : 'image/jpeg');

          if (item.mediaType === 'image' && Platform.OS !== 'web') {
            try {
              const context = ImageManipulator.manipulate(item.uri);
              if (!item.width || item.width > 1080) {
                context.resize({ width: 1080 });
              }
              const rendered = await context.renderAsync();
              const saved = await rendered.saveAsync({
                compress: 0.8,
                format: SaveFormat.JPEG,
              });
              uploadUri = saved.uri;
              fileName = `meme-${Date.now()}-${idx}.jpg`;
              mimeType = 'image/jpeg';
              context.release();
              rendered.release();
            } catch (compErr) {
              console.warn('Image compression skipped, using original:', compErr);
            }
          }

          if (Platform.OS === 'web') {
            const blob = await (await fetch(uploadUri)).blob();
            formData.append('files', blob, fileName);
          } else {
            formData.append('files', {
              uri: uploadUri,
              name: fileName,
              type: mimeType,
            } as any);
          }
        }
        formData.append('title', cleanTitle);
        formData.append('tags', finalTags.join(','));
        if (detectiveSuggestionId) {
          formData.append('detectiveSuggestionId', detectiveSuggestionId);
        }
        res = await memesApi.upload(formData);
      } else if (effectiveMedia.uri) {
        const uploadsMatch = effectiveMedia.uri.match(/(\/uploads\/.+)$/);
        const submitUrl = uploadsMatch ? uploadsMatch[1] : effectiveMedia.uri;
        res = await memesApi.upload({
          title: cleanTitle,
          tags: finalTags.join(','),
          mediaUrl: submitUrl,
          mediaType: effectiveMedia.mediaType === 'video' ? 'VIDEO' : 'IMAGE',
          ...(detectiveSuggestionId ? { detectiveSuggestionId } : {}),
        });
      }

      if (res && res.id) {
        createdMemeId = res.id;
        if (isAdmin) {
          await adminApi.approvePendingMeme(res.id);
        }
      }
      if (res && (res.imageUrl || res.mediaUrl)) {
        resolvedImageUrl = resolveMediaUrl(res.imageUrl || res.mediaUrl);
      }
    } catch (apiErr: any) {
      setIsSubmitting(false);
      Alert.alert(
        'Yükleme Hatası',
        apiErr?.message || 'Meme sunucuya yüklenemedi. Lütfen internet ve sunucu bağlantınızı kontrol edin.'
      );
      return;
    }

    setIsSubmitting(false);
    setSelectedMediaList([]);
    setMediaUrl('');
    setTitle('');
    setTagInput('');
    setAddedTags([]);

    const pendingMemeItem: MemeItem = {
      id: createdMemeId || `pending-${Date.now()}`,
      title: cleanTitle,
      imageUrl: resolvedImageUrl,
      mediaType: effectiveMedia.mediaType,
      tags: finalTags,
      uploaderNickname: currentUserNickname,
      rating: 5,
      ratingCount: 1,
      description:
        effectiveMedia.mediaType === 'video'
          ? 'Kullanıcı tarafından video meme olarak eklendi.'
          : 'Kullanıcı tarafından eklendi.',
    };

    const confirmTitle = isAdmin
      ? 'Meme Sisteme Eklendi! 🚀'
      : 'Meme Onaya Gönderildi! ⏳🎉';
    const confirmMsg = isAdmin
      ? `"${cleanTitle}" başlıklı meme onaylandı ve keşfet ile arama sonuçlarında yayınlandı.`
      : `"${cleanTitle}" başlıklı meme moderatör onayına iletildi. Onaylandıktan sonra keşfet ve arama sonuçlarında yayınlanacaktır.`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(`${confirmTitle}\n\n${confirmMsg}`);
      onAddMeme(pendingMemeItem);
    } else {
      Alert.alert(confirmTitle, confirmMsg, [
        {
          text: 'Tamam',
          onPress: () => {
            onAddMeme(pendingMemeItem);
          },
        },
      ]);
    }
  };

  return (
    <View style={styles.screenContainer}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: topInset + 8 },
          ]}
        >
          {/* Top Bar: Back Button + Colorful Title */}
          <View style={styles.topHeaderRow}>
            <Pressable onPress={onBack} style={styles.backBtn}>
              <CartoonCornerGloss size="sm" top={2.5} left={3} />
              <ArrowLeft size={22} color="#000000" strokeWidth={3} />
            </Pressable>

            <Pressable onPress={onBack} style={styles.titleCenter}>
              <ColorfulTitle fontSize={34} />
            </Pressable>

            <View style={styles.headerSpacer} />
          </View>

          {/* Page Subtitle Banner */}
          <View style={styles.pageHeaderRow}>
            <View>
              <Text style={styles.pageTitle}>Yeni Meme Ekle 🎨</Text>
              <RoughCornerAccent width={140} height={10} color="#000000" />
            </View>
          </View>

          {/* 1. Photo/Video Upload OR URL Option */}
          <AddMemeMediaSection
            mediaMode={mediaMode}
            onSelectMode={(mode) => {
              setMediaMode(mode);
              setErrorMessage(null);
            }}
            selectedMedia={selectedMedia}
            selectedMediaList={selectedMediaList}
            onClearSelectedMedia={() => setSelectedMediaList([])}
            onRemoveMediaAt={(idx) =>
              setSelectedMediaList((prev) => prev.filter((_, i) => i !== idx))
            }
            onPickFromLibrary={handlePickFromLibrary}
            onCaptureCamera={handleCaptureCamera}
            mediaUrl={mediaUrl}
            onChangeMediaUrl={handleUrlChange}
            onClearMediaUrl={() => setMediaUrl('')}
            urlMediaType={urlMediaType}
            onSelectUrlMediaType={setUrlMediaType}
            isVideoPaused={isVideoPaused}
          />

          {/* 2. Meme Title Input (Required) */}
          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>Meme Başlığı *</Text>
            <View style={styles.inputBoxWrapper}>
              <View style={styles.inputShadow} pointerEvents="none" />
              <View style={styles.inputSurface}>
                <CartoonCornerGloss size="sm" top={2.5} left={4} />
                <TextInput
                  style={styles.fieldInput}
                  placeholder="Örn: Pazartesi sabahı alarm çalınca ben"
                  placeholderTextColor="#888888"
                  value={title}
                  onChangeText={(val) => {
                    setTitle(val);
                    setErrorMessage(null);
                  }}
                />
              </View>
            </View>
          </View>

          {/* 3. Tags Input + Added Tags under Heading */}
          <AddMemeTagsSection
            addedTags={addedTags}
            tagInput={tagInput}
            onChangeTagInput={(val) => {
              setTagInput(val);
              setErrorMessage(null);
            }}
            onAddTagFromInput={handleAddTagFromInput}
            onRemoveTag={handleRemoveTag}
            onAppendTag={handleAppendTag}
          />

          {/* Validation Error Banner */}
          {errorMessage && (
            <View style={styles.errorBanner}>
              <AlertCircle size={20} color="#000000" strokeWidth={2.5} />
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          )}

          {/* 4. Submit Button */}
          <View style={styles.submitRow}>
            <Animated.View style={{ width: '100%', opacity: uploadPulseAnim }}>
              <CartoonButton
                label={isSubmitting ? `Yükleniyor${loadingDots}` : "Meme'i Yayımla!"}
                onPress={handleSubmit}
                bgColor={isSubmitting ? CARTOON_COLORS.yellow : CARTOON_COLORS.green}
                icon={
                  isSubmitting ? (
                    <ActivityIndicator size="small" color="#000000" />
                  ) : (
                    <UploadCloud size={22} color="#000000" strokeWidth={2.5} />
                  )
                }
                style={styles.fullWidthBtn}
                borderRadius={22}
                shadowSize={5}
              />
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Navigation Bar with 'add' active */}
      <BottomNavBar activeTab="add" onTabPress={onTabPress} />
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#FFFDF7',
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 130,
    alignItems: 'center',
  },
  topHeaderRow: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  },
  titleCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateY: Platform.OS === 'ios' ? 4 : 0 }],
  },
  headerSpacer: {
    width: 40,
  },
  pageHeaderRow: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  pageTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 22,
    color: '#000000',
  },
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
  inputSurface: {
    position: 'relative',
    zIndex: 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    paddingHorizontal: 14,
    height: 50,
    justifyContent: 'center',
  },
  fieldInput: {
    ...CARTOON_FONTS.semiBold,
    backgroundColor: '#FFFFFF',
    fontSize: 15,
    color: '#000000',
    paddingVertical: 6,
  },
  errorBanner: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: CARTOON_COLORS.pastelPink,
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  errorBannerText: {
    flex: 1,
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  submitRow: {
    width: '100%',
    maxWidth: 360,
    marginTop: 10,
    alignItems: 'center',
  },
  fullWidthBtn: {
    width: '100%',
  },
});
