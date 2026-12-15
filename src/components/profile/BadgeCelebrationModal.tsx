import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
  useWindowDimensions,
} from 'react-native';
import { ArrowRight, Sparkles, X } from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonButton,
  CartoonCard,
} from '../cartoon/CartoonUI';
import { BadgeLevelUpEvent } from '../../services/badgeCelebrationStore';
import { PrestigeBadgeEmblem } from './PrestigeBadgeEmblem';

interface BadgeCelebrationModalProps {
  event: BadgeLevelUpEvent | null;
  remainingCount?: number;
  onClose: () => void;
}

interface ConfettiPieceSpec {
  id: number;
  color: string;
  size: number;
  isCircle: boolean;
  targetX: number;
  targetY: number;
  rotateDeg: number;
  delayRatio: number;
}

const CONFETTI_COLORS = [
  CARTOON_COLORS.yellow,
  CARTOON_COLORS.cyan,
  CARTOON_COLORS.green,
  CARTOON_COLORS.orange,
  CARTOON_COLORS.pink,
  '#A855F7',
  '#FFFFFF',
];

const CONFETTI_SPECS: ConfettiPieceSpec[] = Array.from({ length: 26 }, (_, idx) => {
  const angle = (idx / 26) * Math.PI * 2 + (idx % 3) * 0.14;
  const radius = 95 + (idx % 5) * 32;
  return {
    id: idx,
    color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
    size: 7 + (idx % 4) * 2.5,
    isCircle: idx % 3 === 0,
    targetX: Math.cos(angle) * radius,
    targetY: Math.sin(angle) * radius * 0.85 + 90,
    rotateDeg: (idx % 2 === 0 ? 1 : -1) * (180 + (idx % 5) * 90),
    delayRatio: (idx % 4) * 0.05,
  };
});

const TIER_PILL_STYLES: Record<number, { bg: string; text: string }> = {
  0: { bg: '#F1F5F9', text: '#475569' },
  1: { bg: '#FED7AA', text: '#7C2D12' },
  2: { bg: '#E2E8F0', text: '#0F172A' },
  3: { bg: '#FEF08A', text: '#78350F' },
  4: { bg: '#BAE6FD', text: '#0C4A6E' },
};

export const BadgeCelebrationModal: React.FC<BadgeCelebrationModalProps> = ({
  event,
  remainingCount = 0,
  onClose,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const isNarrow = windowWidth < 360;

  const cardScale = useRef(new Animated.Value(0.82)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const badgePop = useRef(new Animated.Value(0.55)).current;
  const confettiProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!event) return;

    if (Platform.OS !== 'web') {
      try {
        Vibration.vibrate([0, 70, 55, 110]);
      } catch {
        // ignore vibration permission or hardware errors
      }
    }

    cardScale.setValue(0.82);
    cardOpacity.setValue(0);
    badgePop.setValue(0.55);
    confettiProgress.setValue(0);

    Animated.parallel([
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 6,
        tension: 95,
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(110),
        Animated.spring(badgePop, {
          toValue: 1,
          friction: 4.5,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(confettiProgress, {
        toValue: 1,
        duration: 1350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [event, cardScale, cardOpacity, badgePop, confettiProgress]);

  if (!event) return null;

  const isFirstUnlock = event.previousTier === 0;
  const prevPill = TIER_PILL_STYLES[event.previousTier] || TIER_PILL_STYLES[0];
  const newPill = TIER_PILL_STYLES[event.newTier] || TIER_PILL_STYLES[1];

  const headerPillText = isFirstUnlock
    ? 'YENİ ROZET KAZANDIN!'
    : 'ROZET SEVİYE ATLADI!';

  const congratsMessage = isFirstUnlock
    ? `Tebrikler! ${event.categoryTitle} alanında ilk rozetin olan "${event.newTitle}" (${event.newTierName}) rozetini kazandın! Topluluğa kattığın enerji harika.`
    : `Harikasın! "${event.previousTitle}" rozetinden "${event.newTitle}" (${event.newTierName}) seviyesine yükseldin! Başarıların artarak devam etsin.`;

  const prevSize = isNarrow ? 48 : 56;
  const newSize = isNarrow ? 58 : 68;

  return (
    <Modal
      visible={Boolean(event)}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        {/* Confetti Layer */}
        <View style={styles.confettiStage} pointerEvents="none">
          {CONFETTI_SPECS.map((piece) => {
            const translateX = confettiProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, piece.targetX],
            });
            const translateY = confettiProgress.interpolate({
              inputRange: [0, 0.35, 1],
              outputRange: [-20, piece.targetY * 0.35 - 55, piece.targetY],
            });
            const rotate = confettiProgress.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', `${piece.rotateDeg}deg`],
            });
            const opacity = confettiProgress.interpolate({
              inputRange: [0, 0.12, 0.78, 1],
              outputRange: [0, 1, 1, 0],
            });

            return (
              <Animated.View
                key={piece.id}
                style={[
                  styles.confettiPiece,
                  {
                    width: piece.size,
                    height: piece.isCircle ? piece.size : piece.size * 0.55,
                    borderRadius: piece.isCircle ? piece.size / 2 : 2,
                    backgroundColor: piece.color,
                    opacity,
                    transform: [{ translateX }, { translateY }, { rotate }],
                  },
                ]}
              />
            );
          })}
        </View>

        <Animated.View
          style={[
            styles.modalShell,
            {
              opacity: cardOpacity,
              transform: [{ scale: cardScale }],
            },
          ]}
        >
          <CartoonCard
            borderRadius={26}
            shadowOffset={6}
            bgColor="#FFFFFF"
            showGloss={false}
            contentStyle={[styles.cardInner, isNarrow && styles.cardInnerNarrow]}
          >
            {/* Header Row */}
            <View style={styles.headerRow}>
              <View style={styles.headerPill}>
                <Sparkles size={13} color="#000000" strokeWidth={2.8} />
                <Text style={styles.headerPillText} numberOfLines={1}>
                  {headerPillText}
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                style={styles.closeBtn}
                hitSlop={8}
                accessibilityLabel="Kapat"
              >
                <X size={17} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            {/* Category Title */}
            <Text style={styles.categoryLabel}>{event.categoryTitle}</Text>

            {/* Previous -> New Badge Comparison */}
            <View
              style={[
                styles.comparisonRow,
                isNarrow && styles.comparisonRowNarrow,
              ]}
            >
              {/* Previous Badge */}
              <View
                style={[
                  styles.badgeBox,
                  styles.prevBadgeBox,
                  isNarrow && styles.badgeBoxNarrow,
                ]}
              >
                <Text style={styles.boxTopLabel}>Önceki</Text>
                <PrestigeBadgeEmblem
                  badgeKey={event.badgeKey}
                  tier={event.previousTier}
                  locked={isFirstUnlock}
                  size={prevSize}
                />
                <Text style={styles.prevBadgeTitle} numberOfLines={2}>
                  {isFirstUnlock ? 'Kilitli' : event.previousTitle}
                </Text>
                <View style={[styles.tierPill, { backgroundColor: prevPill.bg }]}>
                  <Text style={[styles.tierPillText, { color: prevPill.text }]}>
                    {isFirstUnlock ? 'Başlangıç' : event.previousTierName}
                  </Text>
                </View>
              </View>

              {/* Center Arrow */}
              <View style={styles.arrowCircle}>
                <ArrowRight size={18} color="#000000" strokeWidth={3} />
              </View>

              {/* New Badge */}
              <View
                style={[
                  styles.badgeBox,
                  styles.newBadgeBox,
                  isNarrow && styles.badgeBoxNarrow,
                ]}
              >
                <Text style={[styles.boxTopLabel, styles.boxTopLabelNew]}>
                  Yeni
                </Text>
                <Animated.View style={{ transform: [{ scale: badgePop }] }}>
                  <PrestigeBadgeEmblem
                    badgeKey={event.badgeKey}
                    tier={event.newTier}
                    size={newSize}
                  />
                </Animated.View>
                <Text style={styles.newBadgeTitle} numberOfLines={2}>
                  {event.newTitle}
                </Text>
                <View style={[styles.tierPill, { backgroundColor: newPill.bg }]}>
                  <Text style={[styles.tierPillText, { color: newPill.text }]}>
                    {event.newTierName}
                  </Text>
                </View>
              </View>
            </View>

            {/* Congratulatory Message */}
            <View style={styles.messageBox}>
              <Text style={styles.messageText}>{congratsMessage}</Text>
            </View>

            <CartoonButton
              label={
                remainingCount > 0
                  ? `Sıradaki Rozet (${remainingCount})`
                  : 'Harika! 🎉'
              }
              onPress={onClose}
              bgColor={CARTOON_COLORS.yellow}
              textColor="#000000"
              borderRadius={16}
              shadowSize={3.5}
              style={styles.actionBtn}
              faceStyle={styles.actionBtnFace}
              textStyle={styles.actionBtnText}
            />
          </CartoonCard>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  confettiStage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
    elevation: 20,
  },
  confettiPiece: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.28)',
  },
  modalShell: {
    width: '100%',
    maxWidth: 370,
    zIndex: 10,
  },
  cardInner: {
    padding: 18,
  },
  cardInnerNarrow: {
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    flexShrink: 1,
  },
  headerPillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11.5,
    color: '#000000',
    letterSpacing: 0.3,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 12,
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  comparisonRowNarrow: {
    gap: 5,
  },
  badgeBox: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 2,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 144,
    gap: 5,
  },
  badgeBoxNarrow: {
    minHeight: 132,
    paddingVertical: 9,
    paddingHorizontal: 5,
  },
  prevBadgeBox: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
  },
  newBadgeBox: {
    backgroundColor: '#FEF9C3',
    borderColor: '#000000',
    borderWidth: 2.5,
  },
  boxTopLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 10.5,
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  boxTopLabelNew: {
    color: '#92400E',
    ...CARTOON_FONTS.extraBold,
  },
  prevBadgeTitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#475569',
    textAlign: 'center',
  },
  newBadgeTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#000000',
    textAlign: 'center',
  },
  tierPill: {
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tierPillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10.5,
  },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  messageBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  messageText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    lineHeight: 19,
    color: '#1E293B',
    textAlign: 'center',
  },
  actionBtn: {
    width: '100%',
    alignSelf: 'stretch',
  },
  actionBtnFace: {
    width: '100%',
    paddingVertical: 11,
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 15,
  },
});
