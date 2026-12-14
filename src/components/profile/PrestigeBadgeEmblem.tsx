import React from 'react';
import { Image, View, StyleSheet } from 'react-native';
import { Lock } from 'lucide-react-native';
import { UserBadgeProgress } from '../../services/api';
import { BADGE_IMAGES } from './badgeAssets';

interface PrestigeBadgeEmblemProps {
  badgeKey: UserBadgeProgress['key'];
  tier: number; // 0 = locked preview of tier 1, 1..4 = specific tier
  locked?: boolean;
  size?: number;
}

export const PrestigeBadgeEmblem: React.FC<PrestigeBadgeEmblemProps> = ({
  badgeKey,
  tier,
  locked = false,
  size = 48,
}) => {
  const effectiveTier = (tier >= 1 && tier <= 4 ? tier : 1) as 1 | 2 | 3 | 4;
  const isLocked = locked || tier === 0;
  const source = BADGE_IMAGES[badgeKey]?.[effectiveTier];

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Image
        source={source}
        style={[
          { width: size, height: size },
          isLocked && styles.lockedImage,
        ]}
        resizeMode="contain"
      />
      {isLocked && (
        <View style={styles.lockBadge} pointerEvents="none">
          <Lock size={Math.max(9, Math.round(size * 0.22))} color="#E2E8F0" strokeWidth={2.5} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedImage: {
    opacity: 0.28,
  },
  lockBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 9,
    padding: 3,
  },
});
