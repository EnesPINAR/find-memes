import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Play, Star } from 'lucide-react-native';
import {
  CartoonCard,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { MemeItem } from '../../types/meme';
import { extractYouTubeVideoId } from '../VideoPreviewPlayer';
import { isVideoMeme } from './exploreModalStyles';

interface ExploreMasonryPinProps {
  meme: MemeItem;
  cardHeight: number;
  avgRating: number;
  onPress: (meme: MemeItem) => void;
}

export const ExploreMasonryPin: React.FC<ExploreMasonryPinProps> = ({
  meme,
  cardHeight,
  avgRating,
  onPress,
}) => {
  const formattedAvg = Number(avgRating).toFixed(1).replace('.', ',');
  const itemUploader = `@${meme.uploaderNickname || 'anonim'}`;
  const isVideo = isVideoMeme(meme);
  const ytId = isVideo ? extractYouTubeVideoId(meme.imageUrl) : null;

  return (
    <View style={styles.pinItemContainer}>
      <CartoonCard
        onPress={() => onPress(meme)}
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
              style={{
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
              }}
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

        {/* Top Right Uploader Handle on Pin */}
        <View style={styles.pinTopRightUploader} pointerEvents="none">
          <Text
            numberOfLines={1}
            style={[styles.pinUploaderText, styles.pinUploaderStroke]}
          >
            {itemUploader}
          </Text>
          <Text numberOfLines={1} style={styles.pinUploaderText}>
            {itemUploader}
          </Text>
        </View>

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

      {/* Clean Single-Line Caption Footer */}
      <View style={styles.pinFooterBlock}>
        <Pressable onPress={() => onPress(meme)}>
          <Text style={styles.pinTitleText} numberOfLines={1}>
            {meme.title}
          </Text>
        </Pressable>
      </View>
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
  pinTopRightUploader: {
    position: 'absolute',
    top: 7,
    right: 9,
    maxWidth: '82%',
  },
  pinUploaderText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10.5,
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  pinUploaderStroke: {
    position: 'absolute',
    top: 1,
    left: 1,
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
  },
  pinTitleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#0F172A',
  },
});
