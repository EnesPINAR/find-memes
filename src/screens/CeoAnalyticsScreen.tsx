import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  BarChart3,
  Crown,
  Users,
  Image as ImageIcon,
  Heart,
  Bell,
  Clock,
  Calendar,
  TrendingUp,
  Award,
  Search,
  Tag,
  ShieldAlert,
} from 'lucide-react-native';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import {
  CartoonCard,
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import {
  CartoonVerticalBarChart,
  CartoonHorizontalMeterList,
} from '../components/ceo/CeoAnalyticsCharts';
import { adminApi, CeoAnalyticsResponse } from '../services/api';

interface CeoAnalyticsScreenProps {
  onBackToHome: () => void;
  onTabPress: (tab: TabType) => void;
  onOpenUserProfile: (username: string) => void;
}

const PERIOD_OPTIONS: { value: 7 | 30 | 90; label: string }[] = [
  { value: 7, label: '7 Gün' },
  { value: 30, label: '30 Gün' },
  { value: 90, label: '90 Gün' },
];

export const CeoAnalyticsScreen: React.FC<CeoAnalyticsScreenProps> = ({
  onBackToHome,
  onTabPress,
  onOpenUserProfile,
}) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const topInset =
    Platform.OS === 'web' && windowWidth > 500 ? 48 : Math.max(insets.top, 20);
  const isNarrow = windowWidth < 360;

  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<CeoAnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (selectedDays: 7 | 30 | 90, showMainLoader = true) => {
      if (showMainLoader && !data) {
        setIsLoading(true);
      }
      setErrorMsg(null);
      try {
        const res = await adminApi.getCeoAnalytics(selectedDays);
        setData(res);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Analitik verileri yüklenemedi.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [data]
  );

  useEffect(() => {
    loadAnalytics(days, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadAnalytics(days, false);
  }, [days, loadAnalytics]);

  const ov = data?.overview;
  const habits = data?.habits;

  return (
    <View style={[styles.safeArea, { paddingTop: topInset }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={CARTOON_COLORS.green}
            colors={[CARTOON_COLORS.green]}
          />
        }
      >
        {/* Top Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={onBackToHome} style={styles.backBtn}>
            <CartoonCornerGloss size="sm" top={2.5} left={3} />
            <ArrowLeft size={20} color="#000000" strokeWidth={3} />
          </Pressable>

          <View style={styles.headerCenter}>
            <View style={styles.ceoBadge}>
              <Crown size={12} color="#000000" strokeWidth={2.8} />
              <Text style={styles.ceoBadgeText}>CEO • ANALİTİK</Text>
            </View>
            <Text style={styles.screenTitle}>Kullanıcı Analitiği</Text>
          </View>

          <View style={styles.headerRightSpacer} />
        </View>

        {/* Period Filter Pills */}
        <View style={styles.periodRow}>
          {PERIOD_OPTIONS.map((opt) => {
            const active = days === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setDays(opt.value)}
                style={[
                  styles.periodPill,
                  active && styles.periodPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.periodPillText,
                    active && styles.periodPillTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading && !data ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={CARTOON_COLORS.green} />
            <Text style={styles.loadingText}>Veriler analiz ediliyor...</Text>
          </View>
        ) : errorMsg && !data ? (
          <CartoonCard
            borderRadius={20}
            shadowOffset={4}
            bgColor="#FEE2E2"
            style={styles.sectionCard}
            contentStyle={styles.errorCardContent}
          >
            <Text style={styles.errorTitle}>Veri Alınamadı</Text>
            <Text style={styles.errorDesc}>{errorMsg}</Text>
            <CartoonButton
              label="Tekrar Dene"
              onPress={() => loadAnalytics(days, true)}
              bgColor={CARTOON_COLORS.yellow}
              borderRadius={16}
              shadowSize={3}
              style={{ alignSelf: 'center', marginTop: 10 }}
              faceStyle={{
                height: 40,
                paddingVertical: 0,
                paddingHorizontal: 18,
                borderWidth: 2.5,
              }}
            />
          </CartoonCard>
        ) : ov && habits ? (
          <>
            {/* 1. Genel Bakış KPI Kartları */}
            <View style={styles.kpiGrid}>
              <CartoonCard
                borderRadius={18}
                shadowOffset={4}
                bgColor={CARTOON_COLORS.pastelYellow}
                style={[styles.kpiCard, isNarrow && styles.kpiCardFull]}
                contentStyle={styles.kpiContent}
              >
                <View style={styles.kpiHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: CARTOON_COLORS.yellow }]}>
                    <Users size={16} color="#000000" strokeWidth={2.6} />
                  </View>
                  <Text style={styles.kpiLabel}>Toplam Kullanıcı</Text>
                </View>
                <Text style={styles.kpiValue}>{ov.totalUsers}</Text>
                <Text style={styles.kpiSub}>
                  +{ov.newUsers7d} (7g) • {ov.activeSessionUsers} aktif oturum
                </Text>
              </CartoonCard>

              <CartoonCard
                borderRadius={18}
                shadowOffset={4}
                bgColor={CARTOON_COLORS.pastelBlue}
                style={[styles.kpiCard, isNarrow && styles.kpiCardFull]}
                contentStyle={styles.kpiContent}
              >
                <View style={styles.kpiHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: CARTOON_COLORS.cyan }]}>
                    <ImageIcon size={16} color="#000000" strokeWidth={2.6} />
                  </View>
                  <Text style={styles.kpiLabel}>Aktif Meme</Text>
                </View>
                <Text style={styles.kpiValue}>{ov.totalActiveMemes}</Text>
                <Text style={styles.kpiSub}>
                  {ov.pendingMemes} onay bekliyor
                </Text>
              </CartoonCard>

              <CartoonCard
                borderRadius={18}
                shadowOffset={4}
                bgColor={CARTOON_COLORS.pastelPink}
                style={[styles.kpiCard, isNarrow && styles.kpiCardFull]}
                contentStyle={styles.kpiContent}
              >
                <View style={styles.kpiHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: CARTOON_COLORS.pink }]}>
                    <Heart size={16} color="#000000" strokeWidth={2.6} />
                  </View>
                  <Text style={styles.kpiLabel}>Etkileşim</Text>
                </View>
                <Text style={styles.kpiValue}>{ov.totalInteractions}</Text>
                <Text style={styles.kpiSub}>
                  Ort. {ov.avgRatingScore.toFixed(1).replace('.', ',')} ★ ({ov.totalRatings} oy)
                </Text>
              </CartoonCard>

              <CartoonCard
                borderRadius={18}
                shadowOffset={4}
                bgColor={CARTOON_COLORS.pastelGreen}
                style={[styles.kpiCard, isNarrow && styles.kpiCardFull]}
                contentStyle={styles.kpiContent}
              >
                <View style={styles.kpiHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: CARTOON_COLORS.green }]}>
                    <Bell size={16} color="#000000" strokeWidth={2.6} />
                  </View>
                  <Text style={styles.kpiLabel}>Bildirim & Güvenlik</Text>
                </View>
                <Text style={styles.kpiValue}>%{ov.notificationsEnabledPct}</Text>
                <Text style={styles.kpiSub}>
                  Bildirim açık • {ov.totalReports} şikayet
                </Text>
              </CartoonCard>
            </View>

            {/* 2. En Yoğun Zaman Özeti */}
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFBEB"
              style={styles.sectionCard}
              contentStyle={styles.sectionCardInner}
            >
              <View style={styles.sectionTitleRow}>
                <BarChart3 size={18} color="#000000" strokeWidth={2.6} />
                <Text style={styles.sectionTitle}>
                  Kullanım Alışkanlıkları Özeti ({days} Gün)
                </Text>
              </View>

              <View style={styles.peakRow}>
                <View style={styles.peakBox}>
                  <Clock size={16} color="#000000" strokeWidth={2.5} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.peakLabel}>En Yoğun Saat (TR)</Text>
                    <Text style={styles.peakValue}>{habits.peakHourLabel}</Text>
                  </View>
                </View>

                <View style={styles.peakBox}>
                  <Calendar size={16} color="#000000" strokeWidth={2.5} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.peakLabel}>En Yoğun Gün</Text>
                    <Text style={styles.peakValue}>{habits.peakDayLabel}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.avgRow}>
                <View style={styles.avgPill}>
                  <Text style={styles.avgValue}>
                    {habits.perUserAverages.uploadsPerUser}
                  </Text>
                  <Text style={styles.avgLabel}>Kişi başı meme</Text>
                </View>
                <View style={styles.avgPill}>
                  <Text style={styles.avgValue}>
                    {habits.perUserAverages.ratingsPerUser}
                  </Text>
                  <Text style={styles.avgLabel}>Kişi başı puan</Text>
                </View>
                <View style={styles.avgPill}>
                  <Text style={styles.avgValue}>
                    {habits.perUserAverages.savesPerUser}
                  </Text>
                  <Text style={styles.avgLabel}>Kişi başı kayıt</Text>
                </View>
              </View>
            </CartoonCard>

            {/* 3. Saatlik Aktivite Dağılımı */}
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFFFF"
              style={styles.sectionCard}
              contentStyle={styles.sectionCardInner}
            >
              <View style={styles.sectionTitleRow}>
                <Clock size={17} color="#000000" strokeWidth={2.6} />
                <Text style={styles.sectionTitle}>Saatlik Aktivite (TR Saati)</Text>
              </View>
              <CartoonVerticalBarChart
                data={habits.hourlyBuckets.map((b) => ({
                  label: b.label,
                  value: b.count,
                }))}
                barColor={CARTOON_COLORS.cyan}
                peakColor={CARTOON_COLORS.yellow}
              />
            </CartoonCard>

            {/* 4. Haftanın Günleri Dağılımı */}
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFFFF"
              style={styles.sectionCard}
              contentStyle={styles.sectionCardInner}
            >
              <View style={styles.sectionTitleRow}>
                <Calendar size={17} color="#000000" strokeWidth={2.6} />
                <Text style={styles.sectionTitle}>Haftalık Kullanım Yoğunluğu</Text>
              </View>
              <CartoonVerticalBarChart
                data={habits.weekdayBuckets.map((b) => ({
                  label: b.label,
                  value: b.count,
                }))}
                barColor={CARTOON_COLORS.purple}
                peakColor={CARTOON_COLORS.orange}
              />
            </CartoonCard>

            {/* 5. Son 7 Günlük Trend */}
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFFFF"
              style={styles.sectionCard}
              contentStyle={styles.sectionCardInner}
            >
              <View style={styles.sectionTitleRow}>
                <TrendingUp size={17} color="#000000" strokeWidth={2.6} />
                <Text style={styles.sectionTitle}>
                  Son 7 Gün (İşlem & Yeni Üye)
                </Text>
              </View>
              <CartoonVerticalBarChart
                data={habits.dailyTrend.map((d) => ({
                  label: d.label,
                  value: d.actions,
                  subLabel: d.newUsers > 0 ? `+${d.newUsers}` : undefined,
                }))}
                barColor={CARTOON_COLORS.green}
                peakColor={CARTOON_COLORS.yellow}
              />
            </CartoonCard>

            {/* 6. İçerik Türü & Puanlama Alışkanlıkları */}
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFFFF"
              style={styles.sectionCard}
              contentStyle={styles.sectionCardInner}
            >
              <View style={styles.sectionTitleRow}>
                <ImageIcon size={17} color="#000000" strokeWidth={2.6} />
                <Text style={styles.sectionTitle}>İçerik Türü Tercihleri</Text>
              </View>
              <CartoonHorizontalMeterList
                items={[
                  {
                    label: 'Fotoğraf Memeler',
                    value: habits.mediaBreakdown.image,
                    color: CARTOON_COLORS.cyan,
                  },
                  {
                    label: 'Video Memeler',
                    value: habits.mediaBreakdown.video,
                    color: CARTOON_COLORS.pink,
                  },
                  {
                    label: 'Kaydırmalı (Carousel)',
                    value: habits.mediaBreakdown.carousel,
                    color: CARTOON_COLORS.yellow,
                  },
                ]}
              />

              <View style={styles.innerDivider} />

              <View style={styles.sectionTitleRow}>
                <Award size={17} color="#000000" strokeWidth={2.6} />
                <Text style={styles.sectionTitle}>Yıldız Puanlama Dağılımı</Text>
              </View>
              <CartoonHorizontalMeterList
                items={habits.ratingDistribution.map((r) => ({
                  label: `${r.score} ★`,
                  value: r.count,
                  color:
                    r.score >= 4
                      ? CARTOON_COLORS.green
                      : r.score === 3
                        ? CARTOON_COLORS.yellow
                        : CARTOON_COLORS.orange,
                  suffix: 'oy',
                }))}
              />
            </CartoonCard>

            {/* 7. Özellik Kullanımı & Güvenlik */}
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFFFF"
              style={styles.sectionCard}
              contentStyle={styles.sectionCardInner}
            >
              <View style={styles.sectionTitleRow}>
                <Search size={17} color="#000000" strokeWidth={2.6} />
                <Text style={styles.sectionTitle}>Topluluk & Özellik Kullanımı</Text>
              </View>

              <View style={styles.miniStatsGrid}>
                <View style={styles.miniStatBox}>
                  <Text style={styles.miniStatVal}>{ov.totalDetectiveRequests}</Text>
                  <Text style={styles.miniStatLbl}>Dedektif Talebi</Text>
                </View>
                <View style={styles.miniStatBox}>
                  <Text style={styles.miniStatVal}>{ov.totalDetectiveSuggestions}</Text>
                  <Text style={styles.miniStatLbl}>Dedektif Önerisi</Text>
                </View>
                <View style={styles.miniStatBox}>
                  <Text style={styles.miniStatVal}>{ov.totalTagSuggestions}</Text>
                  <Text style={styles.miniStatLbl}>Etiket Önerisi</Text>
                </View>
                <View style={styles.miniStatBox}>
                  <Text style={styles.miniStatVal}>{ov.totalBlocks}</Text>
                  <Text style={styles.miniStatLbl}>Engelleme</Text>
                </View>
              </View>

              <View style={styles.safetyMetaRow}>
                <ShieldAlert size={14} color="#475569" strokeWidth={2.5} />
                <Text style={styles.safetyMetaText}>
                  Bugün katılan: {ov.newUsersToday} • Pasif/Askıda hesap: {ov.inactiveUsers}
                </Text>
              </View>
            </CartoonCard>

            {/* 8. Popüler Etiketler */}
            {data.topTags.length > 0 && (
              <CartoonCard
                borderRadius={20}
                shadowOffset={4}
                bgColor="#FFFFFF"
                style={styles.sectionCard}
                contentStyle={styles.sectionCardInner}
              >
                <View style={styles.sectionTitleRow}>
                  <Tag size={17} color="#000000" strokeWidth={2.6} />
                  <Text style={styles.sectionTitle}>En Çok Kullanılan Etiketler</Text>
                </View>
                <View style={styles.tagsWrap}>
                  {data.topTags.map((t, idx) => (
                    <View
                      key={t.name}
                      style={[
                        styles.tagChip,
                        idx === 0 && { backgroundColor: CARTOON_COLORS.yellow },
                      ]}
                    >
                      <Text style={styles.tagChipText}>
                        #{t.name} ({t.count})
                      </Text>
                    </View>
                  ))}
                </View>
              </CartoonCard>
            )}

            {/* 9. En Aktif Kullanıcılar */}
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFFFF"
              style={styles.sectionCard}
              contentStyle={styles.sectionCardInner}
            >
              <View style={styles.sectionTitleRow}>
                <Crown size={17} color="#000000" strokeWidth={2.6} />
                <Text style={styles.sectionTitle}>En Aktif Kullanıcılar (Top 10)</Text>
              </View>

              {data.topUsers.length === 0 ? (
                <Text style={styles.emptyUsersText}>Henüz kullanıcı verisi yok.</Text>
              ) : (
                <View style={styles.usersList}>
                  {data.topUsers.map((u, idx) => (
                    <Pressable
                      key={u.id}
                      onPress={() => onOpenUserProfile(u.username)}
                      style={styles.userRow}
                    >
                      <View style={styles.rankBadge}>
                        <Text style={styles.rankBadgeText}>{idx + 1}</Text>
                      </View>
                      <View
                        style={[
                          styles.avatarCircle,
                          { backgroundColor: u.avatarBg || CARTOON_COLORS.pastelYellow },
                        ]}
                      >
                        <Text style={styles.avatarEmoji}>{u.avatarEmoji || '😎'}</Text>
                      </View>
                      <View style={styles.userMeta}>
                        <Text style={styles.userHandle} numberOfLines={1}>
                          @{u.username}
                        </Text>
                        <Text style={styles.userCounts} numberOfLines={1}>
                          {u.uploaded} meme • {u.ratings} oy • {u.saves} kayıt • {u.detective} dedektif
                        </Text>
                      </View>
                      <View style={styles.scorePill}>
                        <Text style={styles.scorePillText}>{u.activityScore}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}
            </CartoonCard>
          </>
        ) : null}
      </ScrollView>

      <BottomNavBar
        activeTab="ceo_analytics"
        onTabPress={onTabPress}
        isAdmin
        isCeo
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 120,
    alignItems: 'center',
  },
  headerRow: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerCenter: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 8,
  },
  headerRightSpacer: {
    width: 38,
  },
  ceoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginBottom: 3,
  },
  ceoBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10.5,
    color: '#000000',
  },
  screenTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 20,
    color: '#000000',
    textAlign: 'center',
  },
  periodRow: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  periodPill: {
    flex: 1,
    height: 36,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#000000',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodPillActive: {
    backgroundColor: CARTOON_COLORS.yellow,
  },
  periodPillText: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#334155',
  },
  periodPillTextActive: {
    ...CARTOON_FONTS.extraBold,
    color: '#000000',
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#475569',
  },
  errorCardContent: {
    padding: 18,
    alignItems: 'center',
  },
  errorTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
  },
  errorDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#334155',
    textAlign: 'center',
    marginTop: 4,
  },
  kpiGrid: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  kpiCard: {
    width: '48.2%',
  },
  kpiCardFull: {
    width: '100%',
  },
  kpiContent: {
    padding: 12,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  kpiIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11.5,
    color: '#0F172A',
    flex: 1,
  },
  kpiValue: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 24,
    color: '#000000',
    lineHeight: 28,
  },
  kpiSub: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#334155',
    marginTop: 2,
  },
  sectionCard: {
    width: '100%',
    maxWidth: 420,
    marginBottom: 14,
  },
  sectionCardInner: {
    padding: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 12,
  },
  sectionTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 15,
    color: '#000000',
    flex: 1,
  },
  peakRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  peakBox: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  peakLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 10.5,
    color: '#64748B',
  },
  peakValue: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  avgRow: {
    flexDirection: 'row',
    gap: 8,
  },
  avgPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  avgValue: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
  },
  avgLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 10,
    color: '#475569',
    textAlign: 'center',
  },
  innerDivider: {
    height: 2,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },
  miniStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  miniStatBox: {
    width: '48.2%',
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  miniStatVal: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  miniStatLbl: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
    textAlign: 'center',
  },
  safetyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  safetyMetaText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#475569',
    flex: 1,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  tagChip: {
    backgroundColor: CARTOON_COLORS.pastelBlue,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagChipText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  usersList: {
    gap: 8,
  },
  emptyUsersText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 10,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  rankBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 1.8,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 17,
  },
  userMeta: {
    flex: 1,
    minWidth: 0,
  },
  userHandle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  userCounts: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#475569',
  },
  scorePill: {
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  scorePillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11.5,
    color: '#000000',
  },
});
