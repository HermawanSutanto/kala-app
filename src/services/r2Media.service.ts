import * as FileSystem from 'expo-file-system/legacy';

import {
  ensurePhotoDir,
  resolvePhotoUri,
} from '@/services/fileStorage.service';
import {
  getR2WorkerUrl,
  isR2WorkerConfigured,
} from '@/services/firebase.service';

export interface R2UploadResult {
  r2Key: string;
  remoteUrl: string;
}

export interface R2DownloadResult {
  localPath: string;
  sizeBytes: number;
}

function getFileExtension(
  localPath: string,
  qualityMode: 'webp_saver' | 'hd_original'
): 'webp' | 'jpg' {
  if (localPath.toLowerCase().endsWith('.jpg') || localPath.toLowerCase().endsWith('.jpeg')) {
    return 'jpg';
  }
  if (localPath.toLowerCase().endsWith('.webp')) {
    return 'webp';
  }
  return qualityMode === 'hd_original' ? 'jpg' : 'webp';
}

export async function uploadPhotoToR2(params: {
  localPath: string;
  spaceId: string;
  photoId: string;
  qualityMode: 'webp_saver' | 'hd_original';
  idToken: string;
}): Promise<R2UploadResult> {
  if (!isR2WorkerConfigured()) {
    throw new Error('URL Cloudflare Worker R2 belum dikonfigurasi di .env');
  }

  const workerUrl = getR2WorkerUrl();
  const ext = getFileExtension(params.localPath, params.qualityMode);
  const fileName = `${params.photoId}.${ext}`;
  const targetUrl = `${workerUrl}/media/${encodeURIComponent(params.spaceId)}/${encodeURIComponent(fileName)}`;
  const localUri = resolvePhotoUri(params.localPath);
  const contentType = ext === 'webp' ? 'image/webp' : 'image/jpeg';

  const result = await FileSystem.uploadAsync(targetUrl, localUri, {
    httpMethod: 'PUT',
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers: {
      Authorization: `Bearer ${params.idToken}`,
      'Content-Type': contentType,
    },
  });

  if (result.status < 200 || result.status >= 300) {
    throw new Error(`Upload R2 gagal (HTTP ${result.status})`);
  }

  try {
    const parsed = JSON.parse(result.body) as { r2Key?: string; remoteUrl?: string };
    return {
      r2Key: parsed.r2Key ?? `spaces/${params.spaceId}/photos/${fileName}`,
      remoteUrl: parsed.remoteUrl ?? targetUrl,
    };
  } catch {
    return {
      r2Key: `spaces/${params.spaceId}/photos/${fileName}`,
      remoteUrl: targetUrl,
    };
  }
}

export async function downloadPhotoFromR2(params: {
  r2Key?: string | null;
  remoteUrl?: string | null;
  spaceId: string;
  photoId: string;
  qualityMode: 'webp_saver' | 'hd_original';
  idToken: string;
}): Promise<R2DownloadResult> {
  await ensurePhotoDir(params.spaceId);

  const workerUrl = getR2WorkerUrl();
  const extFromKey =
    params.r2Key?.toLowerCase().endsWith('.jpg') ||
    params.r2Key?.toLowerCase().endsWith('.jpeg') ||
    params.remoteUrl?.toLowerCase().endsWith('.jpg')
      ? 'jpg'
      : params.r2Key?.toLowerCase().endsWith('.webp') ||
          params.remoteUrl?.toLowerCase().endsWith('.webp')
        ? 'webp'
        : params.qualityMode === 'hd_original'
          ? 'jpg'
          : 'webp';

  let sourceUrl = params.remoteUrl?.trim() || '';
  if (!sourceUrl && params.r2Key && isR2WorkerConfigured()) {
    const fileName = params.r2Key.split('/').pop() || `${params.photoId}.${extFromKey}`;
    sourceUrl = `${workerUrl}/media/${encodeURIComponent(params.spaceId)}/${encodeURIComponent(fileName)}`;
  }

  if (!sourceUrl) {
    throw new Error('URL R2 tidak tersedia untuk mengunduh foto');
  }

  const relativePath = `photos/${params.spaceId}/${params.photoId}.${extFromKey}`;
  const destinationUri = resolvePhotoUri(relativePath);

  const downloaded = await FileSystem.downloadAsync(sourceUrl, destinationUri, {
    headers: {
      Authorization: `Bearer ${params.idToken}`,
    },
  });

  if (downloaded.status < 200 || downloaded.status >= 300) {
    throw new Error(`Gagal mengunduh foto dari R2 (HTTP ${downloaded.status})`);
  }

  const info = await FileSystem.getInfoAsync(destinationUri);
  const sizeBytes =
    info.exists && 'size' in info && typeof info.size === 'number' ? info.size : 0;

  return {
    localPath: relativePath,
    sizeBytes,
  };
}

export async function deletePhotoFromR2(params: {
  spaceId: string;
  photoId: string;
  r2Key?: string | null;
  idToken: string;
}): Promise<void> {
  if (!isR2WorkerConfigured() || !params.r2Key) return;
  const workerUrl = getR2WorkerUrl();
  const fileName = params.r2Key.split('/').pop() || `${params.photoId}.webp`;
  const targetUrl = `${workerUrl}/media/${encodeURIComponent(params.spaceId)}/${encodeURIComponent(fileName)}`;

  const res = await fetch(targetUrl, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${params.idToken}`,
    },
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Gagal hapus media R2 (HTTP ${res.status})`);
  }
}
