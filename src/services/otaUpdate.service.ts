import * as Updates from 'expo-updates';

export interface OtaStatusInfo {
  isEnabled: boolean;
  channel: string;
  runtimeVersion: string;
  updateIdShort: string | null;
}

export type OtaCheckResult =
  | { status: 'unsupported'; message: string }
  | { status: 'up_to_date'; message: string }
  | { status: 'ready_to_reload'; message: string }
  | { status: 'error'; message: string };

/**
 * Reads safe read-only metadata about the active EAS Update runtime configuration.
 */
export function getOtaStatusInfo(): OtaStatusInfo {
  const runtime =
    typeof Updates.runtimeVersion === 'string' && Updates.runtimeVersion.trim().length > 0
      ? Updates.runtimeVersion
      : '1.0.0';
  const channel =
    typeof Updates.channel === 'string' && Updates.channel.trim().length > 0
      ? Updates.channel
      : 'production';
  const updateIdShort =
    typeof Updates.updateId === 'string' && Updates.updateId.length >= 8
      ? Updates.updateId.slice(0, 8)
      : null;

  return {
    isEnabled: Boolean(Updates.isEnabled) && !__DEV__,
    channel,
    runtimeVersion: runtime,
    updateIdShort,
  };
}

/**
 * Checks EAS Update for a newer JS bundle on the configured channel and downloads it.
 */
export async function checkAndFetchOtaUpdate(): Promise<OtaCheckResult> {
  if (__DEV__ || !Updates.isEnabled) {
    return {
      status: 'unsupported',
      message: 'OTA hanya aktif pada build rilis (APK/AAB).',
    };
  }

  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return {
        status: 'up_to_date',
        message: 'Aplikasi sudah menggunakan versi terbaru.',
      };
    }

    const fetched = await Updates.fetchUpdateAsync();
    if (!fetched.isNew) {
      return {
        status: 'up_to_date',
        message: 'Aplikasi sudah menggunakan versi terbaru.',
      };
    }

    return {
      status: 'ready_to_reload',
      message: 'Pembaruan berhasil diunduh. Muat ulang aplikasi untuk menerapkan.',
    };
  } catch (err) {
    return {
      status: 'error',
      message:
        err instanceof Error && err.message
          ? `Gagal memeriksa pembaruan: ${err.message}`
          : 'Gagal memeriksa pembaruan OTA.',
    };
  }
}

/**
 * Reloads the JS runtime so a freshly downloaded OTA update takes effect immediately.
 */
export async function reloadForOtaUpdate(): Promise<void> {
  await Updates.reloadAsync();
}
