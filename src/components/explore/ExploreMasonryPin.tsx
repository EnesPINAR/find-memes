import React, { useCallback } from 'react';
import { MemeItem } from '../../types/meme';
import { MemeMasonryCard } from '../cartoon/MemeMasonryCard';

interface ExploreMasonryPinProps {
  meme: MemeItem;
  cardHeight: number;
  avgRating: number;
  onPress: (meme: MemeItem) => void;
}

const ExploreMasonryPinComponent: React.FC<ExploreMasonryPinProps> = ({
  meme,
  cardHeight,
  avgRating,
  onPress,
}) => {
  const handlePress = useCallback(() => {
    onPress(meme);
  }, [onPress, meme]);

  return (
    <MemeMasonryCard
      meme={meme}
      cardHeight={cardHeight}
      avgRating={avgRating}
      theme="light"
      onPress={handlePress}
    />
  );
};

export const ExploreMasonryPin = React.memo(ExploreMasonryPinComponent);
