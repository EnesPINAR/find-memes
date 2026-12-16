import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import {
  AndroidImportance,
  addNotificationResponseReceivedListener,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { usersApi } from './api';

if (Platform.OS !== 'web') {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

let cachedPushToken: string | null = null;

async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync('default', {
    name: 'Genel Bildirimler',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FFE600',
  });
}

export async function registerForPushNotificationsAsync(
  promptIfUndetermined = true
): Promise<{ token: string | null; status: 'granted' | 'denied' | 'unavailable' }> {
  if (Platform.OS === 'web' || !Device.isDevice) {
    return { token: null, status: 'unavailable' };
  }

  try {
    await ensureAndroidNotificationChannel();

    const { status: existingStatus } = await getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted' && promptIfUndetermined) {
      const { status } = await requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return { token: null, status: 'denied' };
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      (Constants as any)?.easConfig?.projectId;

    if (!projectId) {
      return { token: null, status: 'unavailable' };
    }

    const tokenData = await getExpoPushTokenAsync({ projectId });
    const token = tokenData?.data || null;
    if (token) {
      cachedPushToken = token;
      return { token, status: 'granted' };
    }
    return { token: null, status: 'unavailable' };
  } catch {
    return { token: null, status: 'unavailable' };
  }
}

export async function syncPushTokenWithBackend(
  enabled: boolean,
  promptIfUndetermined = true
): Promise<'registered' | 'unregistered' | 'denied' | 'unavailable'> {
  if (!enabled) {
    try {
      await usersApi.unregisterPushToken();
    } catch {
      // ignore unregister failures
    }
    return 'unregistered';
  }

  const res = await registerForPushNotificationsAsync(promptIfUndetermined);
  if (res.status === 'denied') {
    return 'denied';
  }

  const tokenToSend = res.token || cachedPushToken;
  if (!tokenToSend) {
    return 'unavailable';
  }

  try {
    await usersApi.registerPushToken(tokenToSend);
    return 'registered';
  } catch {
    return 'unavailable';
  }
}

export function subscribeNotificationTap(
  onTap: (data: Record<string, any>) => void
): () => void {
  if (Platform.OS === 'web') {
    return () => {};
  }

  const subscription = addNotificationResponseReceivedListener(
    (response) => {
      const data =
        (response?.notification?.request?.content?.data as Record<string, any>) || {};
      onTap(data);
    }
  );

  return () => {
    subscription.remove();
  };
}
