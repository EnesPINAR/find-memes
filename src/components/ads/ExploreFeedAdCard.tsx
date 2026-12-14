import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import {
  CartoonCard,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import {
  getAdsModule,
  getBannerAdUnitId,
  isAdsAvailable,
} from '../../services/adManager';

const ExploreFeedAdCardComponent: React.FC = () => {
  const [hasError, setHasError] = useState(false);

  if (!isAdsAvailable() || hasError) {
    return null;
  }

  const ads = getAdsModule();
  const BannerAd = ads?.BannerAd;
  const BannerAdSize = ads?.BannerAdSize;

  if (!BannerAd || !BannerAdSize) {
    return null;
  }

  return (
    <View style={styles.wrapper}>
      <CartoonCard
        borderRadius={20}
        shadowOffset={4}
        showGloss={false}
        bgColor="#FFFFFF"
        style={styles.cardWrapper}
        contentStyle={styles.cardInner}
      >
        <View style={styles.adBadge} pointerEvents="none">
          <Sparkles size={10} color="#000000" strokeWidth={2.8} />
          <Text style={styles.adBadgeText}>Reklam</Text>
        </View>

        <View style={styles.adBody}>
          <BannerAd
            unitId={getBannerAdUnitId()}
            size={BannerAdSize.MEDIUM_RECTANGLE}
            requestOptions={{
              requestNonPersonalizedAdsOnly: true,
            }}
            onAdFailedToLoad={() => setHasError(true)}
          />
        </View>
      </CartoonCard>

      <View style={styles.footerRow}>
        <Text style={styles.sponsorText} numberOfLines={1}>
          @sponsorlu
        </Text>
        <Text style={styles.titleText} numberOfLines={1}>
          Önerilen İçerik
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    maxWidth: 366,
    alignSelf: 'center',
    marginBottom: 14,
  },
  cardWrapper: {
    width: '100%',
  },
  cardInner: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 28,
    paddingBottom: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adBadge: {
    position: 'absolute',
    top: 7,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    zIndex: 4,
  },
  adBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
  adBody: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 12,
  },
  footerRow: {
    marginTop: 6,
    paddingHorizontal: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  sponsorText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#64748B',
    maxWidth: '46%',
  },
  titleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#0F172A',
    flex: 1,
    textAlign: 'right',
  },
});

export const ExploreFeedAdCard = React.memo(ExploreFeedAdCardComponent);
