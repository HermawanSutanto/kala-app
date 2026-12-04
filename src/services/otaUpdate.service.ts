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

function formatOtaErrorMessage(err: unknown): string {
  const raw = err instanceof Error && err.message ? err.message : '';
  const lower = raw.toLowerCase();
  if (lower.includes('404') || lower.includes('no channel')) {
    return 'Channel pembaruan belum tersedia di server.';
  }
  if (
    lower.includes('network') ||
    lower.includes('internet') ||
    lower.includes('unable to resolve host') ||
    lower.includes('timeout') ||
    lower.includes('failed to connect')
  ) {
    return 'Tidak dapat terhubung ke server pembaruan. Periksa koneksi internet.';
  }
  const cleaned = raw
    .replace(/^Call to function ['"][^'"]+['"] has been rejected\.?\s*(?:→\s*Caused by:\s*)?/i, '')
    .trim();
  return cleaned ? `Gagal memeriksa pembaruan: ${cleaned}` : 'Gagal memeriksa pembaruan OTA.';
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
      message: formatOtaErrorMessage(err),
    };
  }
}

/**
 * Reloads the JS runtime so a freshly downloaded OTA update takes effect immediately.
 */
export async function reloadForOtaUpdate(): Promise<void> {
  await Updates.reloadAsync();
}
