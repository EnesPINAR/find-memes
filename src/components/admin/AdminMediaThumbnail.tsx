import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Layers, Maximize2, Play } from 'lucide-react-native';
import { CARTOON_COLORS, CARTOON_FONTS } from '../cartoon/CartoonUI';
import { resolveMediaUrl } from '../../services/api';
import { extractYouTubeVideoId } from '../VideoPreviewPlayer';
import { MemeMediaSlide } from '../../types/meme';
import { adminCardStyles } from './adminCardStyles';

export interface AdminFullscreenMediaPayload {
  url: string;
  title: string;
  isVideo?: boolean;
  mediaItems?: MemeMediaSlide[];
}

export const isVideoMedia = (url?: string, mediaType?: string): boolean => {
  if (mediaType && mediaType.toLowerCase() === 'video') return true;
  if (!url) return false;
  return Boolean(extractYouTubeVideoId(url)) || /\.(mp4|mov|webm|mkv|avi)(\?.*)?$/i.test(url);
};

interface AdminMediaThumbnailProps {
  url: string;
  title: string;
  mediaType?: string;
  thumbnailUrl?: string | null;
  mediaItems?: MemeMediaSlide[];
  onOpenFullscreen: (media: AdminFullscreenMediaPayload) => void;
}

export const AdminMediaThumbnail: React.FC<AdminMediaThumbnailProps> = ({
  url,
  title,
  mediaType,
  thumbnailUrl,
  mediaItems,
  onOpenFullscreen,
}) => {
  const resolved = resolveMediaUrl(url);
  const resolvedThumb = thumbnailUrl ? resolveMediaUrl(thumbnailUrl) : '';
  const isVideo = isVideoMedia(resolved, mediaType);
  const ytId = isVideo ? extractYouTubeVideoId(resolved) : null;
  const posterUri = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : resolvedThumb;
  const isCarousel = Array.isArray(mediaItems) && mediaItems.length > 1;

  return (
    <Pressable
      style={adminCardStyles.thumbnailWrapper}
      onPress={() =>
        onOpenFullscreen({
          url,
          title,
          isVideo: isVideoMedia(url, mediaType),
          mediaItems,
        })
      }
    >
      {isVideo ? (
        <View
          style={[
            adminCardStyles.thumbnail,
            { backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
          ]}
        >
          {posterUri ? (
            <ExpoImage
              source={{ uri: posterUri }}
              style={adminCardStyles.thumbnail}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          ) : null}
          <View
            style={{
              position: 'absolute',
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: CARTOON_COLORS.yellow,
              borderWidth: 2.5,
              borderColor: '#000000',
              alignItems: 'center',
              justifyContent: 'center',
              paddingLeft: 2,
            }}
          >
            <Play size={16} color="#000000" fill={CARTOON_COLORS.yellow} strokeWidth={2.5} />
          </View>
        </View>
      ) : (
        <ExpoImage
          source={{ uri: resolvedThumb || resolved }}
          style={adminCardStyles.thumbnail}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
        />
      )}

      {isCarousel ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 5,
            right: 5,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            backgroundColor: 'rgba(15, 23, 42, 0.82)',
            borderWidth: 1.5,
            borderColor: '#FFFFFF',
            borderRadius: 9,
            paddingHorizontal: 5,
            paddingVertical: 1.5,
          }}
        >
          <Layers size={10} color="#FFFFFF" strokeWidth={2.6} />
          <Text
            style={{
              ...CARTOON_FONTS.extraBold,
              fontSize: 9.5,
              color: '#FFFFFF',
            }}
          >
            {mediaItems.length}
          </Text>
        </View>
      ) : null}

      <View style={adminCardStyles.zoomHintIcon}>
        <Maximize2 size={12} color="#FFFFFF" strokeWidth={2.8} />
      </View>
    </Pressable>
  );
};
