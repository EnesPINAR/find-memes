import React from 'react';
import { View, Pressable } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Maximize2, Play } from 'lucide-react-native';
import { CARTOON_COLORS } from '../cartoon/CartoonUI';
import { resolveMediaUrl } from '../../services/api';
import { extractYouTubeVideoId } from '../VideoPreviewPlayer';
import { adminCardStyles } from './adminCardStyles';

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
  onOpenFullscreen: (media: { url: string; title: string; isVideo: boolean }) => void;
}

export const AdminMediaThumbnail: React.FC<AdminMediaThumbnailProps> = ({
  url,
  title,
  mediaType,
  thumbnailUrl,
  onOpenFullscreen,
}) => {
  const resolved = resolveMediaUrl(url);
  const resolvedThumb = thumbnailUrl ? resolveMediaUrl(thumbnailUrl) : '';
  const isVideo = isVideoMedia(resolved, mediaType);
  const ytId = isVideo ? extractYouTubeVideoId(resolved) : null;
  const posterUri = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : resolvedThumb;

  return (
    <Pressable
      style={adminCardStyles.thumbnailWrapper}
      onPress={() =>
        onOpenFullscreen({
          url,
          title,
          isVideo: isVideoMedia(url, mediaType),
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
      <View style={adminCardStyles.zoomHintIcon}>
        <Maximize2 size={12} color="#FFFFFF" strokeWidth={2.8} />
      </View>
    </Pressable>
  );
};
