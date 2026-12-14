import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';

const LEFT_HEIGHTS = [175, 130, 195, 150];
const RIGHT_HEIGHTS = [140, 190, 135, 175];

interface SkeletonBlockProps {
  width: number | `${number}%`;
  height: number;
  borderRadius?: number;
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
  style?: ViewStyle;
  pulse: Animated.Value;
}

const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  width,
  height,
  borderRadius = 14,
  bgColor = '#EEF2F6',
  borderColor = 'rgba(15, 23, 42, 0.12)',
  borderWidth = 2,
  style,
  pulse,
}) => (
  <Animated.View
    style={[
      {
        width,
        height,
        borderRadius,
        backgroundColor: bgColor,
        borderWidth,
        borderColor,
        opacity: pulse,
      },
      style,
    ]}
  />
);

function useSkeletonPulse(): Animated.Value {
  const pulse = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.95,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.55,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse]);

  return pulse;
}

export const MasonrySkeletonCard: React.FC<{
  height: number;
  titleWidth?: `${number}%`;
  theme?: 'light' | 'dark';
}> = ({ height, titleWidth = '74%', theme = 'light' }) => {
  const pulse = useSkeletonPulse();
  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(0, 0, 0, 0.12)' : '#EEF2F6';
  const titleBg = isDark ? 'rgba(0, 0, 0, 0.16)' : '#E2E8F0';
  const borderColor = isDark ? 'rgba(0, 0, 0, 0.16)' : 'rgba(15, 23, 42, 0.12)';
  const shadowColor = isDark ? 'rgba(0, 0, 0, 0.10)' : 'rgba(15, 23, 42, 0.08)';

  return (
    <View style={styles.cardWrap}>
      <View style={styles.cardMediaBox}>
        <View
          style={[styles.cardShadow, { backgroundColor: shadowColor }]}
          pointerEvents="none"
        />
        <SkeletonBlock
          width="100%"
          height={height}
          borderRadius={18}
          bgColor={cardBg}
          borderColor={borderColor}
          pulse={pulse}
        />
      </View>
      <SkeletonBlock
        width={titleWidth}
        height={14}
        borderRadius={7}
        bgColor={titleBg}
        borderColor={borderColor}
        borderWidth={1.5}
        style={{ marginTop: 8 }}
        pulse={pulse}
      />
    </View>
  );
};

export const MasonrySkeletonGrid: React.FC<{
  theme?: 'light' | 'dark';
  count?: number;
}> = ({ theme = 'light', count = 6 }) => {
  const pulse = useSkeletonPulse();
  const half = Math.max(1, Math.ceil(count / 2));
  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(0, 0, 0, 0.12)' : '#EEF2F6';
  const titleBg = isDark ? 'rgba(0, 0, 0, 0.16)' : '#E2E8F0';
  const borderColor = isDark ? 'rgba(0, 0, 0, 0.16)' : 'rgba(15, 23, 42, 0.12)';
  const shadowColor = isDark ? 'rgba(0, 0, 0, 0.10)' : 'rgba(15, 23, 42, 0.08)';

  return (
    <View style={styles.masonryRow}>
      <View style={styles.masonryCol}>
        {Array.from({ length: half }).map((_, idx) => {
          const h = LEFT_HEIGHTS[idx % LEFT_HEIGHTS.length];
          return (
            <View key={`sk-l-${idx}`} style={styles.cardWrap}>
              <View style={styles.cardMediaBox}>
                <View
                  style={[styles.cardShadow, { backgroundColor: shadowColor }]}
                  pointerEvents="none"
                />
                <SkeletonBlock
                  width="100%"
                  height={h}
                  borderRadius={18}
                  bgColor={cardBg}
                  borderColor={borderColor}
                  pulse={pulse}
                />
              </View>
              <SkeletonBlock
                width="78%"
                height={14}
                borderRadius={7}
                bgColor={titleBg}
                borderColor={borderColor}
                borderWidth={1.5}
                style={{ marginTop: 8 }}
                pulse={pulse}
              />
            </View>
          );
        })}
      </View>

      <View style={styles.masonryCol}>
        {Array.from({ length: half }).map((_, idx) => {
          const h = RIGHT_HEIGHTS[idx % RIGHT_HEIGHTS.length];
          return (
            <View key={`sk-r-${idx}`} style={styles.cardWrap}>
              <View style={styles.cardMediaBox}>
                <View
                  style={[styles.cardShadow, { backgroundColor: shadowColor }]}
                  pointerEvents="none"
                />
                <SkeletonBlock
                  width="100%"
                  height={h}
                  borderRadius={18}
                  bgColor={cardBg}
                  borderColor={borderColor}
                  pulse={pulse}
                />
              </View>
              <SkeletonBlock
                width="68%"
                height={14}
                borderRadius={7}
                bgColor={titleBg}
                borderColor={borderColor}
                borderWidth={1.5}
                style={{ marginTop: 8 }}
                pulse={pulse}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
};

export const SearchResultsSkeleton: React.FC = () => {
  const pulse = useSkeletonPulse();
  const { width: windowWidth } = useWindowDimensions();
  const effectiveWidth = Platform.OS === 'web' && windowWidth > 500 ? 393 : windowWidth;
  const cardWidth = Math.min(360, effectiveWidth - 36);

  return (
    <View style={styles.searchWrap}>
      <View style={{ width: cardWidth, marginBottom: 12, gap: 8 }}>
        <SkeletonBlock width={130} height={24} borderRadius={10} bgColor="#E2E8F0" pulse={pulse} />
        <SkeletonBlock width={Math.round(cardWidth * 0.75)} height={18} borderRadius={9} bgColor="#EEF2F6" pulse={pulse} />
      </View>

      <View style={[styles.heroCardWrap, { width: cardWidth }]}>
        <View style={styles.heroCardShadow} pointerEvents="none" />
        <SkeletonBlock
          width={cardWidth}
          height={240}
          borderRadius={22}
          bgColor="#EEF2F6"
          pulse={pulse}
        />
      </View>

      <View style={[styles.searchActionsRow, { width: cardWidth }]}>
        <SkeletonBlock width={135} height={28} borderRadius={12} bgColor="#E2E8F0" pulse={pulse} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <SkeletonBlock width={36} height={36} borderRadius={12} bgColor="#EEF2F6" pulse={pulse} />
          <SkeletonBlock width={86} height={36} borderRadius={14} bgColor="#E2E8F0" pulse={pulse} />
        </View>
      </View>

      <View style={[styles.tagsRow, { width: cardWidth }]}>
        <SkeletonBlock width={72} height={26} borderRadius={13} bgColor="#EEF2F6" borderWidth={1.5} pulse={pulse} />
        <SkeletonBlock width={88} height={26} borderRadius={13} bgColor="#EEF2F6" borderWidth={1.5} pulse={pulse} />
        <SkeletonBlock width={64} height={26} borderRadius={13} bgColor="#EEF2F6" borderWidth={1.5} pulse={pulse} />
      </View>

      <View style={{ width: '100%', marginTop: 18 }}>
        <MasonrySkeletonGrid theme="light" count={4} />
      </View>
    </View>
  );
};

export const ProfileHeroSkeleton: React.FC = () => {
  const pulse = useSkeletonPulse();
  const darkFill = 'rgba(0, 0, 0, 0.12)';
  const darkFillStrong = 'rgba(0, 0, 0, 0.16)';
  const darkBorder = 'rgba(0, 0, 0, 0.16)';

  return (
    <View style={styles.profileWrap}>
      <View style={styles.profileHeroBox}>
        <View style={styles.profileHeroRow}>
          <SkeletonBlock
            width={54}
            height={54}
            borderRadius={27}
            bgColor={darkFillStrong}
            borderColor={darkBorder}
            pulse={pulse}
          />
          <View style={{ flex: 1, gap: 8 }}>
            <SkeletonBlock
              width="70%"
              height={18}
              borderRadius={9}
              bgColor={darkFillStrong}
              borderColor={darkBorder}
              pulse={pulse}
            />
            <SkeletonBlock
              width="45%"
              height={14}
              borderRadius={7}
              bgColor={darkFill}
              borderColor={darkBorder}
              borderWidth={1.5}
              pulse={pulse}
            />
          </View>
        </View>
        <SkeletonBlock
          width="90%"
          height={14}
          borderRadius={7}
          bgColor={darkFill}
          borderColor={darkBorder}
          borderWidth={1.5}
          style={{ marginTop: 12 }}
          pulse={pulse}
        />
      </View>

      <View style={styles.profileTabsRow}>
        <SkeletonBlock width="31%" height={38} borderRadius={14} bgColor={darkFillStrong} borderColor={darkBorder} pulse={pulse} />
        <SkeletonBlock width="31%" height={38} borderRadius={14} bgColor={darkFill} borderColor={darkBorder} pulse={pulse} />
        <SkeletonBlock width="31%" height={38} borderRadius={14} bgColor={darkFill} borderColor={darkBorder} pulse={pulse} />
      </View>

      <MasonrySkeletonGrid theme="dark" count={4} />
    </View>
  );
};

export const DetectiveSkeletonList: React.FC<{ count?: number }> = ({ count = 3 }) => {
  const pulse = useSkeletonPulse();

  return (
    <View style={styles.detectiveList}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={`det-sk-${idx}`} style={styles.detectiveCardWrap}>
          <View style={styles.detectiveCardShadow} pointerEvents="none" />
          <View style={styles.detectiveCardInner}>
            <View style={styles.detectiveHeaderRow}>
              <View style={styles.detectiveUserRow}>
                <SkeletonBlock width={38} height={38} borderRadius={19} bgColor="#E2E8F0" pulse={pulse} />
                <View style={{ gap: 6 }}>
                  <SkeletonBlock width={110} height={14} borderRadius={7} bgColor="#E2E8F0" borderWidth={1.5} pulse={pulse} />
                  <SkeletonBlock width={65} height={11} borderRadius={6} bgColor="#EEF2F6" borderWidth={1.5} pulse={pulse} />
                </View>
              </View>
              <SkeletonBlock width={82} height={24} borderRadius={10} bgColor="#E2E8F0" borderWidth={1.5} pulse={pulse} />
            </View>

            <SkeletonBlock width="82%" height={17} borderRadius={8} bgColor="#E2E8F0" borderWidth={1.5} style={{ marginTop: 12 }} pulse={pulse} />
            <SkeletonBlock width="95%" height={13} borderRadius={7} bgColor="#EEF2F6" borderWidth={1.5} style={{ marginTop: 8 }} pulse={pulse} />
            <SkeletonBlock width="70%" height={13} borderRadius={7} bgColor="#EEF2F6" borderWidth={1.5} style={{ marginTop: 6 }} pulse={pulse} />

            <View style={styles.detectiveFooterRow}>
              <SkeletonBlock width={95} height={16} borderRadius={8} bgColor="#EEF2F6" borderWidth={1.5} pulse={pulse} />
              <SkeletonBlock width={128} height={26} borderRadius={10} bgColor="#E2E8F0" borderWidth={1.5} pulse={pulse} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  masonryRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 14,
  },
  masonryCol: {
    flex: 1,
    flexDirection: 'column',
  },
  cardWrap: {
    width: '100%',
    marginBottom: 14,
  },
  cardMediaBox: {
    position: 'relative',
    width: '100%',
  },
  cardShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: -3,
    bottom: -3,
    borderRadius: 18,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
  },
  searchWrap: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 6,
  },
  heroCardWrap: {
    position: 'relative',
    marginBottom: 12,
  },
  heroCardShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    borderRadius: 22,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
  },
  searchActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  profileWrap: {
    width: '100%',
    paddingTop: 6,
  },
  profileHeroBox: {
    marginBottom: 14,
    padding: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.16)',
  },
  profileHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileTabsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
  },
  detectiveList: {
    width: '100%',
    gap: 16,
  },
  detectiveCardWrap: {
    position: 'relative',
    width: '100%',
  },
  detectiveCardShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: -3,
    bottom: -3,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
  },
  detectiveCardInner: {
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(15, 23, 42, 0.12)',
    padding: 14,
  },
  detectiveHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detectiveUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detectiveFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
});
