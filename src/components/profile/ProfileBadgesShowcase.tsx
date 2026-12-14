import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Award, ChevronRight, Trophy, X } from 'lucide-react-native';
import {
  CartoonCard,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { UserBadgeProgress } from '../../services/api';
import { PrestigeBadgeEmblem } from './PrestigeBadgeEmblem';

interface ProfileBadgesShowcaseProps {
  badges: UserBadgeProgress[];
  isOwnProfile?: boolean;
  ownerName?: string;
}

const TIER_ACCENTS: Record<
  number,
  { pillBg: string; pillText: string; border: string; bar: string }
> = {
  0: {
    pillBg: '#F1F5F9',
    pillText: '#475569',
    border: '#94A3B8',
    bar: CARTOON_COLORS.cyan,
  },
  1: {
    pillBg: '#FED7AA',
    pillText: '#7C2D12',
    border: '#000000',
    bar: '#EA580C',
  },
  2: {
    pillBg: '#E2E8F0',
    pillText: '#0F172A',
    border: '#000000',
    bar: '#64748B',
  },
  3: {
    pillBg: '#FEF08A',
    pillText: '#78350F',
    border: '#000000',
    bar: '#F59E0B',
  },
  4: {
    pillBg: '#BAE6FD',
    pillText: '#0C4A6E',
    border: '#000000',
    bar: '#38BDF8',
  },
};

function getTierBadgeSize(tier: number, compact = false): number {
  if (compact) {
    if (tier <= 1) return 34;
    if (tier === 2) return 39;
    if (tier === 3) return 45;
    return 52;
  }
  if (tier <= 1) return 40;
  if (tier === 2) return 45;
  if (tier === 3) return 51;
  return 58;
}

export const ProfileBadgesShowcase: React.FC<ProfileBadgesShowcaseProps> = ({
  badges,
  isOwnProfile = false,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [focusedBadgeKey, setFocusedBadgeKey] = useState<
    UserBadgeProgress['key'] | null
  >(null);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const earnedBadges = useMemo(
    () => badges.filter((b) => b.unlockedTier > 0),
    [badges]
  );

  const totalTierCount = useMemo(
    () => badges.reduce((sum, b) => sum + b.tiers.length, 0) || 24,
    [badges]
  );

  const unlockedTierCount = useMemo(
    () =>
      badges.reduce(
        (sum, b) => sum + b.tiers.filter((t) => t.unlocked).length,
        0
      ),
    [badges]
  );

  if (badges.length === 0) {
    return null;
  }

  if (!isOwnProfile && earnedBadges.length === 0) {
    return null;
  }

  const openCollectionModal = (badgeKey: UserBadgeProgress['key'] | null) => {
    if (!isOwnProfile) return;
    setFocusedBadgeKey(badgeKey);
    setModalVisible(true);
  };

  const isNarrow = windowWidth < 360;

  return (
    <>
      <View style={styles.showcaseWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.badgesScrollContent}
        >
          {earnedBadges.map((badge) => {
            const emblemSize = getTierBadgeSize(badge.unlockedTier, false);
            return isOwnProfile ? (
              <Pressable
                key={badge.key}
                onPress={() => openCollectionModal(badge.key)}
                accessibilityLabel={`${badge.categoryTitle}: ${badge.currentTitle}`}
                style={styles.emblemTouch}
              >
                <PrestigeBadgeEmblem
                  badgeKey={badge.key}
                  tier={badge.unlockedTier}
                  size={emblemSize}
                />
              </Pressable>
            ) : (
              <View key={badge.key} style={styles.emblemTouch}>
                <PrestigeBadgeEmblem
                  badgeKey={badge.key}
                  tier={badge.unlockedTier}
                  size={emblemSize}
                />
              </View>
            );
          })}

          {isOwnProfile && (
            <Pressable
              onPress={() => openCollectionModal(null)}
              accessibilityLabel="Tüm Rozetleri Gör"
              style={styles.trophyPillBtn}
            >
              <Trophy size={14} color="#B45309" strokeWidth={2.5} />
              <Text style={styles.trophyCountText}>
                {earnedBadges.length === 0
                  ? `Rozetler 0/${totalTierCount}`
                  : `${unlockedTierCount}/${totalTierCount}`}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </View>

      {isOwnProfile && (
        <Modal
          visible={modalVisible}
          transparent
          statusBarTranslucent
          animationType="fade"
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.backdrop}>
            <View style={styles.modalShell}>
              <CartoonCard
                borderRadius={24}
                shadowOffset={5}
                bgColor="#FFFFFF"
                showGloss={false}
                contentStyle={styles.modalCardContent}
              >
                <View style={styles.modalHeader}>
                  <View style={styles.modalHeaderLeft}>
                    <View style={styles.trophyBadge}>
                      <Award size={20} color="#000000" strokeWidth={2.6} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle} numberOfLines={1}>
                        Topluluk Seviye Rozetleri
                      </Text>
                      <Text style={styles.modalSubtitle}>
                        {unlockedTierCount} / {totalTierCount} ödüllü rozet açıldı
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => setModalVisible(false)}
                    style={styles.closeBtn}
                    hitSlop={8}
                  >
                    <X size={18} color="#000000" strokeWidth={2.8} />
                  </Pressable>
                </View>

                <ScrollView
                  style={{ maxHeight: Math.round(windowHeight * 0.68) }}
                  contentContainerStyle={styles.modalScrollContent}
                  showsVerticalScrollIndicator={false}
                >
                  {badges.map((badge) => {
                    const isFocused = focusedBadgeKey === badge.key;
                    const accent =
                      TIER_ACCENTS[badge.unlockedTier] || TIER_ACCENTS[0];
                    const progressPct = badge.nextTarget
                      ? Math.min(
                          100,
                          Math.round(
                            (badge.currentCount / badge.nextTarget) * 100
                          )
                        )
                      : 100;

                    return (
                      <View
                        key={badge.key}
                        style={[
                          styles.categoryCard,
                          isFocused && styles.categoryCardFocused,
                        ]}
                      >
                        <View style={styles.categoryHeaderRow}>
                          <View style={styles.categoryHeaderText}>
                            <Text style={styles.categoryTitle} numberOfLines={1}>
                              {badge.categoryTitle.toUpperCase()}
                            </Text>
                            <Text style={styles.categoryDesc}>
                              {badge.description}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.tierStatusPill,
                              {
                                backgroundColor: accent.pillBg,
                                borderColor: accent.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.tierStatusText,
                                { color: accent.pillText },
                              ]}
                            >
                              {badge.unlockedTier > 0
                                ? badge.currentTitle
                                : 'Kilitli'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.progressionRow}>
                          {badge.tiers.map((t, idx) => (
                            <React.Fragment key={`${badge.key}-t-${t.tier}`}>
                              <View style={styles.tierStepCol}>
                                <View
                                  style={[
                                    styles.tierEmblemSlot,
                                    { height: isNarrow ? 54 : 60 },
                                  ]}
                                >
                                  <PrestigeBadgeEmblem
                                    badgeKey={badge.key}
                                    tier={t.tier}
                                    locked={!t.unlocked}
                                    size={getTierBadgeSize(t.tier, isNarrow)}
                                  />
                                </View>
                                <Text
                                  style={[
                                    styles.tierStepLabel,
                                    !t.unlocked && styles.tierStepLabelLocked,
                                  ]}
                                  numberOfLines={2}
                                >
                                  {t.title}
                                </Text>
                              </View>

                              {idx < badge.tiers.length - 1 && (
                                <View
                                  style={[
                                    styles.arrowWrap,
                                    { paddingTop: isNarrow ? 20 : 22 },
                                  ]}
                                >
                                  <ChevronRight
                                    size={14}
                                    color={t.unlocked ? '#D97706' : '#CBD5E1'}
                                    strokeWidth={2.8}
                                  />
                                </View>
                              )}
                            </React.Fragment>
                          ))}
                        </View>

                        <View style={styles.progressMetaRow}>
                          <Text style={styles.progressCountText}>
                            {badge.nextTarget
                              ? `İlerleme: ${badge.currentCount} / ${badge.nextTarget}`
                              : `Toplam: ${badge.currentCount} • Maksimum Seviye`}
                          </Text>
                          <Text style={styles.progressPctText}>
                            %{progressPct}
                          </Text>
                        </View>

                        <View style={styles.progressTrack}>
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${progressPct}%`,
                                backgroundColor: accent.bar,
                              },
                            ]}
                          />
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              </CartoonCard>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  showcaseWrap: {
    width: '100%',
    marginTop: 8,
    marginBottom: 4,
  },
  badgesScrollContent: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingVertical: 2,
  },
  emblemTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophyPillBtn: {
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
  },
  trophyCountText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#0F172A',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  modalShell: {
    width: '100%',
    maxWidth: 430,
  },
  modalCardContent: {
    padding: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  modalHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  trophyBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16.5,
    color: '#000000',
  },
  modalSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#475569',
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
  modalScrollContent: {
    gap: 10,
    paddingBottom: 4,
  },
  categoryCard: {
    backgroundColor: '#FFFDF7',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 12,
  },
  categoryCardFocused: {
    borderWidth: 2.5,
    backgroundColor: '#FFFBEB',
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  categoryHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  categoryTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#000000',
    letterSpacing: 0.4,
  },
  categoryDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#475569',
    marginTop: 1,
  },
  tierStatusPill: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  tierStatusText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10.5,
  },
  progressionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  tierStepCol: {
    flex: 1,
    alignItems: 'center',
  },
  tierEmblemSlot: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  tierStepLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 9.5,
    lineHeight: 12,
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 4,
  },
  tierStepLabelLocked: {
    color: '#64748B',
  },
  arrowWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  progressCountText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#334155',
  },
  progressPctText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
  },
  progressTrack: {
    width: '100%',
    height: 9,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    borderWidth: 1.5,
    borderColor: '#000000',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRightWidth: 1.5,
    borderRightColor: '#000000',
  },
});
