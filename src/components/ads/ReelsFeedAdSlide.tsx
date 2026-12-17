import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonCard,
} from '../cartoon/CartoonUI';
import {
  getAdsModule,
  getTestBannerAdUnitId,
  isAdsAvailable,
} from '../../services/adManager';

interface ReelsFeedAdSlideProps {
  slideWidth: number;
  slideHeight: number;
}

const ReelsFeedAdSlideComponent: React.FC<ReelsFeedAdSlideProps> = ({
  slideWidth,
  slideHeight,
}) => {
  const [hasError, setHasError] = useState(false);

  const ads = isAdsAvailable() ? getAdsModule() : null;
  const BannerAd = ads?.BannerAd;
  const BannerAdSize = ads?.BannerAdSize;
  const canRenderNativeBanner = Boolean(BannerAd && BannerAdSize && !hasError);

  return (
    <View
      style={[
        styles.slideContainer,
        { width: slideWidth, height: slideHeight },
      ]}
    >
      <CartoonCard
        borderRadius={24}
        shadowOffset={5}
        showGloss={false}
        bgColor="#FFFDF7"
        style={styles.cardWrapper}
        contentStyle={styles.cardInner}
      >
        {canRenderNativeBanner ? (
          <View style={styles.adBody}>
            <BannerAd
              unitId={getTestBannerAdUnitId()}
              size={BannerAdSize.MEDIUM_RECTANGLE}
              requestOptions={{
                requestNonPersonalizedAdsOnly: true,
              }}
              onAdFailedToLoad={() => setHasError(true)}
            />
          </View>
        ) : (
          <View style={styles.placeholderBox}>
            <View style={styles.placeholderPill}>
              <Text style={styles.placeholderPillText}>TEST REKLAMI</Text>
            </View>
            <Text style={styles.placeholderTitle}>NeydiO? Sponsorlu Alan</Text>
            <Text style={styles.placeholderDesc}>
              Gerçek build&apos;de burada AdMob test reklamı görünür.
            </Text>
          </View>
        )}

        <View style={styles.footerRow}>
          <Text style={styles.sponsorText} numberOfLines={1}>
            @sponsorlu
          </Text>
          <Text style={styles.titleText} numberOfLines={1}>
            Önerilen İçerik
          </Text>
        </View>
      </CartoonCard>

      <Text style={styles.swipeHintText}>
        Akışa devam etmek için yukarı kaydır ↑
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  slideContainer: {
    backgroundColor: '#0B0F19',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 340,
  },
  cardInner: {
    width: '100%',
    backgroundColor: '#FFFDF7',
    paddingTop: 14,
    paddingBottom: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adBody: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 14,
    minHeight: 250,
  },
  placeholderBox: {
    width: '100%',
    minHeight: 220,
    borderRadius: 16,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: '#000000',
    backgroundColor: CARTOON_COLORS.pastelYellow,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderPill: {
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  placeholderPillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
    letterSpacing: 0.4,
  },
  placeholderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
    textAlign: 'center',
  },
  placeholderDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    color: '#334155',
    textAlign: 'center',
    lineHeight: 18,
  },
  footerRow: {
    width: '100%',
    marginTop: 10,
    paddingHorizontal: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sponsorText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#64748B',
  },
  titleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#0F172A',
    flex: 1,
    textAlign: 'right',
  },
  swipeHintText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 18,
    textAlign: 'center',
  },
});

export const ReelsFeedAdSlide = React.memo(ReelsFeedAdSlideComponent);
