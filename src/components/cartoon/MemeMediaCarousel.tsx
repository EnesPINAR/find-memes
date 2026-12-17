import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { MemeItem, MemeMediaSlide } from '../../types/meme';
import { resolveMediaUrl } from '../../services/api';
import { VideoPreviewPlayer } from '../VideoPreviewPlayer';
import { CARTOON_COLORS, CARTOON_FONTS } from './CartoonUI';

export function getMemeSlides(meme: MemeItem): MemeMediaSlide[] {
  if (Array.isArray(meme.mediaItems) && meme.mediaItems.length > 0) {
    return meme.mediaItems
      .filter((item) => Boolean(item?.url))
      .map((item) => ({
        url: resolveMediaUrl(item.url),
        thumbnailUrl: item.thumbnailUrl ? resolveMediaUrl(item.thumbnailUrl) : null,
        mediaType: item.mediaType === 'video' ? 'video' : 'image',
      }));
  }

  return [
    {
      url: resolveMediaUrl(meme.imageUrl),
      thumbnailUrl: meme.thumbnailUrl ? resolveMediaUrl(meme.thumbnailUrl) : null,
      mediaType: meme.mediaType === 'video' ? 'video' : 'image',
    },
  ];
}

interface MemeMediaCarouselProps {
  meme: MemeItem;
  width: number;
  height: number;
  paused?: boolean;
  autoPlay?: boolean;
  contentFit?: 'cover' | 'contain';
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
  onPressImage?: () => void;
  onMeasureRatio?: (memeId: string, ratio: number) => void;
  showCounterBadge?: boolean;
}

export const MemeMediaCarousel: React.FC<MemeMediaCarouselProps> = ({
  meme,
  width,
  height,
  paused = false,
  autoPlay = false,
  contentFit = 'cover',
  initialIndex = 0,
  onIndexChange,
  onPressImage,
  onMeasureRatio,
  showCounterBadge = true,
}) => {
  const slides = useMemo(() => getMemeSlides(meme), [meme]);
  const [activeIndex, setActiveIndex] = useState(
    Math.max(0, Math.min(initialIndex, Math.max(0, slides.length - 1)))
  );
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const safeIdx = Math.max(
      0,
      Math.min(initialIndex, Math.max(0, slides.length - 1))
    );
    setActiveIndex(safeIdx);
    if (scrollRef.current && width > 0) {
      scrollRef.current.scrollTo({ x: safeIdx * width, animated: false });
    }
  }, [meme.id, initialIndex, slides.length, width]);

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const offsetX = e.nativeEvent.contentOffset.x;
    const nextIdx = Math.max(
      0,
      Math.min(slides.length - 1, Math.round(offsetX / width))
    );
    if (nextIdx !== activeIndex) {
      setActiveIndex(nextIdx);
      onIndexChange?.(nextIdx);
    }
  };

  const goToIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, nextIdx));
    setActiveIndex(clamped);
    onIndexChange?.(clamped);
    scrollRef.current?.scrollTo({ x: clamped * width, animated: true });
  };

  const isMulti = slides.length > 1;

  return (
    <View style={[styles.container, { width, height }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={isMulti}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
        style={{ width, height }}
        contentContainerStyle={{ height }}
      >
        {slides.map((slide, idx) => {
          const isSlideActive = idx === activeIndex;
          if (slide.mediaType === 'video') {
            return (
              <View key={`${meme.id}-slide-${idx}`} style={{ width, height }}>
                <VideoPreviewPlayer
                  uri={slide.url}
                  height={height}
                  paused={Boolean(paused) || !isSlideActive}
                  autoPlay={autoPlay}
                />
              </View>
            );
          }

          return (
            <Pressable
              key={`${meme.id}-slide-${idx}`}
              disabled={!onPressImage}
              onPress={onPressImage}
              style={{ width, height }}
            >
              <ExpoImage
                source={{ uri: slide.url }}
                style={{ width, height }}
                contentFit={contentFit}
                cachePolicy="memory-disk"
                transition={150}
                onLoad={(e) => {
                  if (idx === 0 && onMeasureRatio) {
                    const w = e.source?.width;
                    const h = e.source?.height;
                    if (w && h) {
                      onMeasureRatio(meme.id, w / h);
                    }
                  }
                }}
              />
            </Pressable>
          );
        })}
      </ScrollView>

      {isMulti && showCounterBadge && (
        <View style={styles.counterBadge} pointerEvents="none">
          <Text style={styles.counterBadgeText}>
            {activeIndex + 1}/{slides.length}
          </Text>
        </View>
      )}

      {isMulti && Platform.OS === 'web' && activeIndex > 0 && (
        <Pressable
          onPress={() => goToIndex(activeIndex - 1)}
          style={[styles.webArrowBtn, { left: 8 }]}
          hitSlop={6}
        >
          <ChevronLeft size={16} color="#FFFFFF" strokeWidth={3} />
        </Pressable>
      )}

      {isMulti && Platform.OS === 'web' && activeIndex < slides.length - 1 && (
        <Pressable
          onPress={() => goToIndex(activeIndex + 1)}
          style={[styles.webArrowBtn, { right: 8 }]}
          hitSlop={6}
        >
          <ChevronRight size={16} color="#FFFFFF" strokeWidth={3} />
        </Pressable>
      )}

      {isMulti && (
        <View style={styles.dotsRow} pointerEvents="none">
          {slides.map((_, idx) => (
            <View
              key={`dot-${idx}`}
              style={[
                styles.dot,
                idx === activeIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  counterBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    zIndex: 12,
  },
  counterBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  webArrowBtn: {
    position: 'absolute',
    top: '50%',
    marginTop: -14,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 14,
  },
  dotsRow: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    zIndex: 12,
  },
  dot: {
    height: 7,
    borderRadius: 4,
    borderWidth: 1.2,
    borderColor: '#000000',
  },
  dotActive: {
    width: 16,
    backgroundColor: CARTOON_COLORS.yellow,
  },
  dotInactive: {
    width: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
});
