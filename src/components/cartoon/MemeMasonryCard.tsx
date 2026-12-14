import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Clock, Layers, Play, Star } from 'lucide-react-native';
import {
  CartoonCard,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from './CartoonUI';
import { MemeItem } from '../../types/meme';
import { extractYouTubeVideoId } from '../VideoPreviewPlayer';
import { isVideoMeme } from '../explore/exploreModalStyles';

export interface MemeMasonryCardProps {
  meme: MemeItem;
  cardHeight: number;
  avgRating?: number;
  pendingLabel?: string | null;
  theme?: 'light' | 'dark';
  fallbackTitle?: string;
  onPress: () => void;
}

const MemeMasonryCardComponent: React.FC<MemeMasonryCardProps> = ({
  meme,
  cardHeight,
  avgRating,
  pendingLabel = null,
  theme = 'light',
  fallbackTitle = 'Meme',
  onPress,
}) => {
  const formattedAvg = Number(avgRating ?? meme.rating ?? 0)
    .toFixed(1)
    .replace('.', ',');
  const itemUploader = `@${meme.uploaderNickname || 'anonim'}`;
  const isVideo = isVideoMeme(meme);
  const ytId = isVideo ? extractYouTubeVideoId(meme.imageUrl) : null;
  const isDark = theme === 'dark';

  return (
    <View style={styles.pinItemContainer}>
      <CartoonCard
        onPress={onPress}
        borderRadius={20}
        shadowOffset={4}
        showGloss={false}
        style={[styles.pinCardWrapper, { height: cardHeight }]}
        contentStyle={[styles.pinCardInner, { height: cardHeight }]}
      >
        {isVideo ? (
          <View
            style={{
              width: '100%',
              height: cardHeight,
              backgroundColor: '#0F172A',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {ytId ? (
              <ExpoImage
                source={{ uri: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` }}
                recyclingKey={meme.id}
                style={[styles.pinCardImage, { height: cardHeight }]}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={100}
              />
            ) : meme.thumbnailUrl ? (
              <ExpoImage
                source={{ uri: meme.thumbnailUrl }}
                recyclingKey={meme.id}
                style={[styles.pinCardImage, { height: cardHeight }]}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={100}
              />
            ) : null}
            <View
              pointerEvents="none"
              style={styles.playCircle}
            >
              <Play
                size={20}
                color="#000000"
                fill={CARTOON_COLORS.yellow}
                strokeWidth={2.5}
              />
            </View>
          </View>
        ) : meme.thumbnailUrl || meme.imageUrl ? (
          <ExpoImage
            source={{ uri: meme.thumbnailUrl || meme.imageUrl }}
            recyclingKey={meme.id}
            style={[styles.pinCardImage, { height: cardHeight }]}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={100}
          />
        ) : null}

        {pendingLabel ? (
          <View style={styles.pinPendingBadge} pointerEvents="none">
            <Clock size={10} color="#000000" strokeWidth={2.8} />
            <Text style={styles.pinPendingBadgeText}>{pendingLabel}</Text>
          </View>
        ) : null}

        {(meme.mediaItems?.length ?? 0) > 1 ? (
          <View style={styles.pinCarouselBadge} pointerEvents="none">
            <Layers size={10} color="#FFFFFF" strokeWidth={2.6} />
            <Text style={styles.pinCarouselBadgeText}>
              {meme.mediaItems?.length}
            </Text>
          </View>
        ) : null}

        {/* Bottom Overlay Row: Left Rating + Right Uploader Nickname */}
        <View style={styles.pinBottomOverlayRow} pointerEvents="none">
          <View style={styles.pinBottomLeftRating}>
            <View style={styles.pinRatingTextWrap}>
              <Text style={[styles.pinRatingText, styles.pinRatingStroke]}>
                {formattedAvg}
              </Text>
              <Text style={styles.pinRatingText}>{formattedAvg}</Text>
            </View>
            <Star
              size={11}
              color="#000000"
              fill={CARTOON_COLORS.yellow}
              strokeWidth={2.4}
            />
          </View>

          <View style={styles.pinBottomRightUploaderWrap}>
            <Text
              style={styles.pinBottomRightUploaderText}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {itemUploader}
            </Text>
          </View>
        </View>
      </CartoonCard>

      <Pressable onPress={onPress} style={styles.pinFooterBlock}>
        <Text
          style={[
            styles.pinTitleText,
            isDark && styles.pinTitleTextDark,
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {meme.title || fallbackTitle}
        </Text>
      </Pressable>
    </View>
  );
};

export const MemeMasonryCard = React.memo(MemeMasonryCardComponent);

const styles = StyleSheet.create({
  pinItemContainer: {
    width: '100%',
    marginBottom: 14,
  },
  pinCardWrapper: {
    width: '100%',
  },
  pinCardInner: {
    width: '100%',
    backgroundColor: '#0F172A',
  },
  pinCardImage: {
    width: '100%',
  },
  playCircle: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  pinPendingBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  pinPendingBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 9.5,
    color: '#000000',
  },
  pinCarouselBadge: {
    position: 'absolute',
    top: 7,
    right: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  pinCarouselBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 9.5,
    color: '#FFFFFF',
  },
  pinBottomOverlayRow: {
    position: 'absolute',
    bottom: 7,
    left: 9,
    right: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  pinBottomLeftRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'transparent',
    flexShrink: 0,
  },
  pinBottomRightUploaderWrap: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-end',
  },
  pinBottomRightUploaderText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10.5,
    color: '#FFFFFF',
    textAlign: 'right',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 2.5,
  },
  pinRatingTextWrap: {
    position: 'relative',
  },
  pinRatingText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 2.5,
  },
  pinRatingStroke: {
    position: 'absolute',
    top: 1,
    left: 1,
    color: '#000000',
  },
  pinFooterBlock: {
    marginTop: 6,
    paddingHorizontal: 3,
  },
  pinTitleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#0F172A',
    textAlign: 'left',
  },
  pinTitleTextDark: {
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 2.5,
  },
});
