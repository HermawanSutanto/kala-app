import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { getR2WorkerUrl, isR2WorkerConfigured } from '@/services/firebase.service';
import {
  ensureNotificationChannel,
  requestLocalNotificationPermission,
} from '@/services/localNotification.service';

export const SOCIAL_CHANNEL_ID = 'kala-social';
const FALLBACK_EAS_PROJECT_ID = 'fabba171-1d97-41c1-aab4-b46bd3cbaaa5';

export interface PushRegistrationResult {
  token: string | null;
  error: string | null;
}

export interface PushDispatchResult {
  ok: boolean;
  sent: number;
  failed: number;
  recipientCount: number;
  error?: string;
}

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

export async function initNotificationChannels(): Promise<void> {
  try {
    await ensureNotificationChannel();
    await ensureSocialNotificationChannel();
  } catch {
    // Best-effort channel initialization on app startup
  }
}

export async function registerExpoPushTokenDetailed(): Promise<PushRegistrationResult> {
  try {
    const granted = await requestLocalNotificationPermission();
    if (!granted) {
      return {
        token: null,
        error: 'Izin notifikasi Android belum diaktifkan di pengaturan HP.',
      };
    }
    await ensureSocialNotificationChannel();

    const easExtra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
    const projectId =
      Constants.easConfig?.projectId ?? easExtra?.eas?.projectId ?? FALLBACK_EAS_PROJECT_ID;
    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenRes.data?.trim() || null;
    return {
      token,
      error: token ? null : 'Token Expo Push kosong',
    };
  } catch (err) {
    return {
      token: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function registerExpoPushToken(): Promise<string | null> {
  const res = await registerExpoPushTokenDetailed();
  return res.token;
}

export async function sendSpacePushNotification(params: {
  spaceId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  idToken: string | null;
  testSelf?: boolean;
}): Promise<PushDispatchResult> {
  if (!isR2WorkerConfigured()) {
    return {
      ok: false,
      sent: 0,
      failed: 0,
      recipientCount: 0,
      error: 'URL Worker R2 belum dikonfigurasi',
    };
  }
  if (!params.idToken) {
    return {
      ok: false,
      sent: 0,
      failed: 0,
      recipientCount: 0,
      error: 'Sesi login Firebase tidak ditemukan',
    };
  }

  try {
    const workerUrl = getR2WorkerUrl();
    const res = await fetch(`${workerUrl}/notify/${encodeURIComponent(params.spaceId)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: params.title,
        body: params.body,
        data: params.data ?? {},
        ...(params.testSelf ? { testSelf: true } : {}),
      }),
    });

    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      sent?: number;
      failed?: number;
      recipientCount?: number;
      errors?: string[];
      error?: string;
    } | null;

    if (!res.ok || !json?.ok) {
      const msg =
        json?.errors?.[0] ??
        json?.error ??
        `Worker membalas status HTTP ${res.status}`;
      return {
        ok: false,
        sent: json?.sent ?? 0,
        failed: json?.failed ?? 0,
        recipientCount: json?.recipientCount ?? 0,
        error: msg,
      };
    }

    return {
      ok: true,
      sent: json.sent ?? 0,
      failed: json.failed ?? 0,
      recipientCount: json.recipientCount ?? 0,
    };
  } catch (err) {
    return {
      ok: false,
      sent: 0,
      failed: 0,
      recipientCount: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
