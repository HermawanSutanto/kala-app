import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { getR2WorkerUrl, isR2WorkerConfigured } from '@/services/firebase.service';
import { requestLocalNotificationPermission } from '@/services/localNotification.service';

export const SOCIAL_CHANNEL_ID = 'kala-social';
const FALLBACK_EAS_PROJECT_ID = 'fabba171-1d97-41c1-aab4-b46bd3cbaaa5';

export async function ensureSocialNotificationChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(SOCIAL_CHANNEL_ID, {
      name: 'Aktivitas Ruang Bersama',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 220, 120, 220],
      lightColor: '#C85A4B',
    });
  }
}

export async function registerExpoPushToken(): Promise<string | null> {
  try {
    const granted = await requestLocalNotificationPermission();
    if (!granted) return null;
    await ensureSocialNotificationChannel();

    const easExtra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
    const projectId =
      Constants.easConfig?.projectId ?? easExtra?.eas?.projectId ?? FALLBACK_EAS_PROJECT_ID;
    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    return tokenRes.data || null;
  } catch {
    // Gracefully return null in simulator, dev builds without FCM, or missing permissions
    return null;
  }
}

export async function sendSpacePushNotification(params: {
  spaceId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  idToken: string | null;
}): Promise<void> {
  if (!isR2WorkerConfigured() || !params.idToken) return;
  try {
    const workerUrl = getR2WorkerUrl();
    await fetch(`${workerUrl}/notify/${encodeURIComponent(params.spaceId)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: params.title,
        body: params.body,
        data: params.data ?? {},
      }),
    });
  } catch {
    // Non-blocking best-effort push dispatch
  }
}
