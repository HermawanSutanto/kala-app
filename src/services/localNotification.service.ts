import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import {
  addDaysToIso,
  getTodayDateKey,
  parseIsoDate,
  resolveNextOccurrenceIso,
} from '@/utils/date.utils';

const REMINDER_CHANNEL_ID = 'kala-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Pengingat Tanggal Penting',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: '#C85A4B',
    });
  }
}

export async function requestLocalNotificationPermission(): Promise<boolean> {
  try {
    await ensureNotificationChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function scheduleDateReminderH1(params: {
  dateId: string;
  title: string;
  dateIso: string;
  spaceName: string;
  recurring?: boolean;
}): Promise<string | null> {
  try {
    const granted = await requestLocalNotificationPermission();
    if (!granted) return null;

    let effectiveIso = params.recurring
      ? resolveNextOccurrenceIso(params.dateIso, true)
      : params.dateIso;
    let target = parseIsoDate(effectiveIso);
    if (!target) return null;

    // Schedule at 09:00 local time on H-1, with automatic H-0 09:00 fallback if H-1 already passed
    let triggerDate = new Date(
      target.getFullYear(),
      target.getMonth(),
      target.getDate() - 1,
      9,
      0,
      0
    );
    let isSameDayFallback = false;

    if (triggerDate.getTime() <= Date.now()) {
      const h0Trigger = new Date(
        target.getFullYear(),
        target.getMonth(),
        target.getDate(),
        9,
        0,
        0
      );
      if (h0Trigger.getTime() > Date.now()) {
        triggerDate = h0Trigger;
        isSameDayFallback = true;
      } else if (params.recurring) {
        effectiveIso = resolveNextOccurrenceIso(
          params.dateIso,
          true,
          addDaysToIso(getTodayDateKey(), 2)
        );
        target = parseIsoDate(effectiveIso);
        if (!target) return null;
        triggerDate = new Date(
          target.getFullYear(),
          target.getMonth(),
          target.getDate() - 1,
          9,
          0,
          0
        );
      }
    }

    if (triggerDate.getTime() <= Date.now()) {
      return null;
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: isSameDayFallback ? `Hari ini: ${params.title}` : `Besok: ${params.title}`,
        body: isSameDayFallback
          ? `Pengingat dari Space ${params.spaceName}. Saatnya abadikan momen spesial!`
          : `Pengingat H-1 dari Space ${params.spaceName}. Siapkan Daily PAP spesial!`,
        data: { dateId: params.dateId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
    return notificationId;
  } catch {
    return null;
  }
}

export async function cancelScheduledReminder(
  notificationId: string | null | undefined
): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore cancellation errors if notification already fired
  }
}

export async function scheduleDailyStreakReminder(
  hour: number = 20,
  minute: number = 0
): Promise<string | null> {
  try {
    const granted = await requestLocalNotificationPermission();
    if (!granted) return null;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Jangan lupa Daily PAP hari ini!',
        body: 'Jaga streak harianmu di Kala sebelum hari berganti.',
        data: { kind: 'daily_streak' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
  } catch {
    return null;
  }
}

export async function sendImmediateLocalTestNotification(): Promise<{
  ok: boolean;
  error?: string;
}> {
  try {
    const granted = await requestLocalNotificationPermission();
    if (!granted) {
      return {
        ok: false,
        error: 'Izin notifikasi Android belum diaktifkan di pengaturan HP.',
      };
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Tes Notifikasi Lokal Kala',
        body: 'Izin dan channel notifikasi perangkatmu sudah aktif!',
        data: { kind: 'test_local' },
      },
      trigger: null,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
