import { Platform, TurboModuleRegistry } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

let cachedAdsModule: any | null | undefined = undefined;
let adsInitialized = false;
let interstitialInstance: any = null;
let isInterstitialLoaded = false;
let isInterstitialLoading = false;
let memeDetailOpenCount = 0;
let adsDisabledForCurrentUser = false;

export function setAdsDisabledForUser(disabled: boolean): void {
  adsDisabledForCurrentUser = disabled;
}

function isRunningInExpoGo(): boolean {
  return (
    Constants.appOwnership === 'expo' ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  );
}

function hasNativeAdsTurboModule(): boolean {
  try {
    return Boolean(TurboModuleRegistry?.get?.('RNGoogleMobileAdsModule'));
  } catch {
    return false;
  }
}

export function isAdsAvailable(): boolean {
  if (adsDisabledForCurrentUser) return false;
  if (Platform.OS === 'web') return false;
  if (isRunningInExpoGo()) return false;
  if (!hasNativeAdsTurboModule()) return false;
  return getAdsModule() !== null;
}

export function getAdsModule(): any | null {
  if (cachedAdsModule !== undefined) {
    return cachedAdsModule;
  }
  if (Platform.OS === 'web' || isRunningInExpoGo() || !hasNativeAdsTurboModule()) {
    cachedAdsModule = null;
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-google-mobile-ads');
    cachedAdsModule = mod || null;
  } catch {
    cachedAdsModule = null;
  }
  return cachedAdsModule;
}

export function getBannerAdUnitId(): string {
  const envUnit =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS
      : process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID;
  if (envUnit && envUnit.trim()) return envUnit.trim();

  const ads = getAdsModule();
  return ads?.TestIds?.BANNER || 'ca-app-pub-3940256099942544/6300978111';
}

export function getInterstitialAdUnitId(): string {
  const envUnit =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS
      : process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID;
  if (envUnit && envUnit.trim()) return envUnit.trim();

  const ads = getAdsModule();
  return ads?.TestIds?.INTERSTITIAL || 'ca-app-pub-3940256099942544/1033173712';
}

function loadNextInterstitial(): void {
  const ads = getAdsModule();
  if (!ads || isInterstitialLoading) return;

  const { InterstitialAd, AdEventType } = ads;
  if (!InterstitialAd || !AdEventType) return;

  isInterstitialLoading = true;
  isInterstitialLoaded = false;

  const ad = InterstitialAd.createForAdRequest(getInterstitialAdUnitId(), {
    requestNonPersonalizedAdsOnly: true,
  });

  ad.addAdEventListener(AdEventType.LOADED, () => {
    isInterstitialLoaded = true;
    isInterstitialLoading = false;
  });

  ad.addAdEventListener(AdEventType.CLOSED, () => {
    isInterstitialLoaded = false;
    isInterstitialLoading = false;
    loadNextInterstitial();
  });

  ad.addAdEventListener(AdEventType.ERROR, () => {
    isInterstitialLoaded = false;
    isInterstitialLoading = false;
  });

  interstitialInstance = ad;
  try {
    ad.load();
  } catch {
    isInterstitialLoading = false;
  }
}

export function initializeAds(): void {
  if (adsInitialized || !isAdsAvailable()) return;
  const ads = getAdsModule();
  if (!ads?.default) return;

  adsInitialized = true;
  try {
    ads
      .default()
      .initialize()
      .then(() => {
        loadNextInterstitial();
      })
      .catch(() => {
        loadNextInterstitial();
      });
  } catch {
    // Ignore initialization errors in unsupported runtimes
  }
}

/**
 * Tracks meme detail opens and shows an interstitial ad on every 2nd open.
 */
export function trackMemeDetailOpenAndMaybeShowAd(): void {
  if (!isAdsAvailable()) return;
  memeDetailOpenCount += 1;

  if (memeDetailOpenCount % 2 === 0) {
    if (interstitialInstance && isInterstitialLoaded) {
      try {
        interstitialInstance.show();
        isInterstitialLoaded = false;
        return;
      } catch {
        isInterstitialLoaded = false;
      }
    }
    if (!isInterstitialLoading) {
      loadNextInterstitial();
    }
  } else if (!isInterstitialLoaded && !isInterstitialLoading) {
    loadNextInterstitial();
  }
}
