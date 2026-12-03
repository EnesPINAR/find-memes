import React from 'react';
import { MemeItem } from '../../types/meme';
import { MemeMasonryCard } from '../cartoon/MemeMasonryCard';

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
  return (
    <MemeMasonryCard
      meme={meme}
      cardHeight={cardHeight}
      avgRating={avgRating}
      theme="light"
      onPress={() => onPress(meme)}
    />
  );
};
