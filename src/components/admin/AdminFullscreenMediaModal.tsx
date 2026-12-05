import React from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { X } from 'lucide-react-native';
import { CARTOON_FONTS } from '../cartoon/CartoonUI';
import { MemeMediaCarousel } from '../cartoon/MemeMediaCarousel';
import { resolveMediaUrl } from '../../services/api';
import { VideoPreviewPlayer } from '../VideoPreviewPlayer';
import { AdminFullscreenMediaPayload } from './AdminMediaThumbnail';

interface AdminFullscreenMediaModalProps {
  media: AdminFullscreenMediaPayload | null;
  insetTop: number;
  onClose: () => void;
}

export const AdminFullscreenMediaModal: React.FC<AdminFullscreenMediaModalProps> = ({
  media,
  insetTop,
  onClose,
}) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const fsWidth = Platform.OS === 'web' && windowWidth > 500 ? 393 : windowWidth;
  const fsHeight = Math.round(windowHeight * 0.66);
  const isCarousel = Boolean(media?.mediaItems && media.mediaItems.length > 1);

  return (
    <Modal
      visible={Boolean(media)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.fullscreenOverlay}>
        <View
          style={[
            styles.fullscreenHeader,
            { paddingTop: Math.max(insetTop + 8, 24) },
          ]}
        >
          <Text style={styles.fullscreenTitle} numberOfLines={1}>
            {media?.title}
          </Text>
          <Pressable onPress={onClose} style={styles.fullscreenCloseBtn}>
            <X size={20} color="#000000" strokeWidth={3} />
          </Pressable>
        </View>
        {isCarousel && media ? (
          <View style={styles.fullscreenImageArea}>
            <MemeMediaCarousel
              meme={{
                id: `admin-fs-${media.url}`,
                title: media.title,
                imageUrl: media.url,
                mediaType: media.isVideo ? 'video' : 'image',
                mediaItems: media.mediaItems,
                tags: [],
                uploaderNickname: '',
                rating: 0,
                ratingCount: 0,
              }}
              width={fsWidth}
              height={fsHeight}
              paused={!media}
              contentFit="contain"
            />
          </View>
        ) : media?.isVideo ? (
          <View style={styles.fullscreenImageArea}>
            <View
              style={{
                width: '92%',
                borderRadius: 18,
                overflow: 'hidden',
                borderWidth: 3,
                borderColor: '#000000',
                backgroundColor: '#000000',
              }}
            >
              <VideoPreviewPlayer uri={resolveMediaUrl(media.url)} height={340} />
            </View>
          </View>
        ) : (
          <Pressable style={styles.fullscreenImageArea} onPress={onClose}>
            {media && (
              <ExpoImage
                source={{ uri: resolveMediaUrl(media.url) }}
                style={styles.fullscreenImg}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            )}
          </Pressable>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: '#000000E6',
    justifyContent: 'space-between',
  },
  fullscreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  fullscreenTitle: {
    flex: 1,
    fontSize: 16,
    ...CARTOON_FONTS.bold,
    color: '#FFFFFF',
    marginRight: 12,
  },
  fullscreenCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenImageArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  fullscreenImg: {
    width: '100%',
    height: '100%',
  },
});
