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
import { isVideoMeme } from '../explore/exploreModalStyles';

interface SearchAlternativesGridProps {
  alternatives: MemeItem[];
  windowWidth: number;
  onSelectAlternative: (item: MemeItem, index: number) => void;
}

export const SearchAlternativesGrid: React.FC<SearchAlternativesGridProps> = ({
  alternatives,
  windowWidth,
  onSelectAlternative,
}) => {
  return (
    <View style={styles.masonryContainer}>
      {[0, 1].map((colIdx) => (
        <View key={`alt-col-${colIdx}`} style={styles.masonryColumn}>
          {alternatives
            .slice(0, 4)
            .map((item, idx) => ({ item, idx }))
            .filter((_, i) => i % 2 === colIdx)
            .map(({ item: altMeme, idx: originalIndex }) => {
              const ratio =
                altMeme.aspectRatio || (originalIndex % 2 === 0 ? 0.75 : 1.1);
              const clampedRatio = Math.max(0.58, Math.min(1.4, ratio));
              const colW = Math.floor((Math.min(windowWidth - 36, 360) - 12) / 2);
              const cardHeight = Math.max(
                125,
                Math.min(260, Math.round(colW / clampedRatio))
              );
              const formattedAvg = Number(altMeme.rating || 4.5)
                .toFixed(1)
                .replace('.', ',');
              const itemUploader = `@${altMeme.uploaderNickname || 'anonim'}`;
              const isVideo = isVideoMeme(altMeme);
              const ytId = isVideo ? extractYouTubeVideoId(altMeme.imageUrl) : null;

              return (
                <View
                  key={`${altMeme.id}-${originalIndex}`}
                  style={styles.pinItemContainer}
                >
                  <CartoonCard
                    onPress={() => onSelectAlternative(altMeme, originalIndex)}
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
                        ) : altMeme.thumbnailUrl ? (
                          <ExpoImage
                            source={{ uri: altMeme.thumbnailUrl }}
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
                    ) : altMeme.thumbnailUrl || altMeme.imageUrl ? (
                      <ExpoImage
                        source={{ uri: altMeme.thumbnailUrl || altMeme.imageUrl }}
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
                        <Text
                          style={[styles.pinRatingText, styles.pinRatingStroke]}
                        >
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

                  <View style={styles.pinFooterBlock}>
                    <Pressable
                      onPress={() => onSelectAlternative(altMeme, originalIndex)}
                    >
                      <Text style={styles.pinTitleText} numberOfLines={1}>
                        {altMeme.title || 'Alternatif Meme'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  masonryContainer: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  masonryColumn: {
    width: '48.2%',
    flexDirection: 'column',
  },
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
