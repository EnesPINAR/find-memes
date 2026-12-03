import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Clock, Play, Star } from 'lucide-react-native';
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

export const MemeMasonryCard: React.FC<MemeMasonryCardProps> = ({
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
                style={[styles.pinCardImage, { height: cardHeight }]}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
              />
            ) : meme.thumbnailUrl ? (
              <ExpoImage
                source={{ uri: meme.thumbnailUrl }}
                style={[styles.pinCardImage, { height: cardHeight }]}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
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
            style={[styles.pinCardImage, { height: cardHeight }]}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        ) : null}

        {pendingLabel ? (
          <View style={styles.pinPendingBadge} pointerEvents="none">
            <Clock size={10} color="#000000" strokeWidth={2.8} />
            <Text style={styles.pinPendingBadgeText}>{pendingLabel}</Text>
          </View>
        ) : null}

        {/* Bottom Left Small Average Rating */}
        <View style={styles.pinBottomLeftRating} pointerEvents="none">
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
      </CartoonCard>

      <Pressable onPress={onPress} style={styles.pinFooterBlock}>
        <Text
          style={[
            styles.pinUploaderText,
            isDark && styles.pinUploaderTextDark,
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {itemUploader}
        </Text>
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

const styles = StyleSheet.create({
  pinItemContainer: {
    width: '100%',
    marginBottom: 16,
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
  pinBottomLeftRating: {
    position: 'absolute',
    bottom: 7,
    left: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'transparent',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  pinUploaderText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#64748B',
    maxWidth: '46%',
  },
  pinUploaderTextDark: {
    color: CARTOON_COLORS.yellow,
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  pinTitleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#0F172A',
    flex: 1,
    textAlign: 'right',
  },
  pinTitleTextDark: {
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 2.5,
  },
});
