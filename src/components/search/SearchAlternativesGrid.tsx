import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MemeItem } from '../../types/meme';
import { MemeMasonryCard } from '../cartoon/MemeMasonryCard';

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

              return (
                <MemeMasonryCard
                  key={`${altMeme.id}-${originalIndex}`}
                  meme={altMeme}
                  cardHeight={cardHeight}
                  avgRating={Number(altMeme.rating || 4.5)}
                  theme="light"
                  fallbackTitle="Alternatif Meme"
                  onPress={() => onSelectAlternative(altMeme, originalIndex)}
                />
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
});
