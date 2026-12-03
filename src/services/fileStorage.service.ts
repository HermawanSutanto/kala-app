import { Image as RNImage } from 'react-native';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { type Action, SaveFormat, manipulateAsync } from 'expo-image-manipulator';

const ROOT_DIR = FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? '';
const PHOTOS_SUBDIR = 'photos';

export interface SavePhotoOptions {
  sourceUri: string;
  spaceId: string;
  photoId: string;
  hdQuality: boolean;
  stripExif: boolean;
}

export interface SavedPhotoResult {
  relativePath: string;
  sizeBytes: number;
  sizeLabel: string;
  qualityMode: 'webp_saver' | 'hd_original';
}

export function resolvePhotoUri(relativePath: string, fallbackRemoteUrl?: string | null): string {
  if (!relativePath) {
    return fallbackRemoteUrl ?? '';
  }
  if (
    relativePath.startsWith('file://') ||
    relativePath.startsWith('content://') ||
    relativePath.startsWith('https://') ||
    relativePath.startsWith('http://')
  ) {
    return relativePath;
  }
  return `${ROOT_DIR}${relativePath}`;
}

export async function localFileExists(relativePath: string): Promise<boolean> {
  if (!relativePath) return false;
  if (relativePath.startsWith('https://') || relativePath.startsWith('http://')) {
    return false;
  }
  try {
    const uri = resolvePhotoUri(relativePath);
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists && (!('size' in info) || typeof info.size !== 'number' || info.size > 0);
  } catch {
    return false;
  }
}

export async function ensurePhotoDir(spaceId: string): Promise<string> {
  const dirUri = `${ROOT_DIR}${PHOTOS_SUBDIR}/${spaceId}/`;
  const info = await FileSystem.getInfoAsync(dirUri);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dirUri, { intermediates: true });
  }
  return dirUri;
}

export function formatFileSizeLabel(bytes: number, hdQuality: boolean): string {
  const modeTag = hdQuality ? 'HD' : 'WebP';
  if (bytes >= 1_000_000) {
    return `${(bytes / 1_000_000).toFixed(1)} MB · ${modeTag}`;
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB · ${modeTag}`;
}

function getImageDimensions(uri: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    RNImage.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => resolve(null)
    );
  });
}

/**
 * Compresses & re-encodes the photo (stripping EXIF GPS metadata when stripExif=true)
 * without cropping its aspect ratio, and persists it under FileSystem.documentDirectory.
 */
export async function saveProcessedPhoto(options: SavePhotoOptions): Promise<SavedPhotoResult> {
  await ensurePhotoDir(options.spaceId);

  const maxEdge = options.hdQuality ? 1920 : 1280;
  const compress = options.hdQuality ? 0.9 : 0.74;
  const ext = options.hdQuality ? 'jpg' : 'webp';
  const format = options.hdQuality ? SaveFormat.JPEG : SaveFormat.WEBP;

  const dims = await getImageDimensions(options.sourceUri);
  const actions: Action[] = [];
  if (dims && Math.max(dims.width, dims.height) > maxEdge) {
    actions.push(
      dims.width >= dims.height ? { resize: { width: maxEdge } } : { resize: { height: maxEdge } }
    );
  } else if (!dims) {
    actions.push({ resize: { width: maxEdge } });
  }

  const processed = await manipulateAsync(options.sourceUri, actions, {
    compress,
    format,
  });

  // Note: manipulateAsync creates a freshly re-encoded image without EXIF GPS tags.
  // Keeping explicit flag parameter preserves intent for native camera extensions.
  void options.stripExif;

  const relativePath = `${PHOTOS_SUBDIR}/${options.spaceId}/${options.photoId}.${ext}`;
  const destinationUri = resolvePhotoUri(relativePath);
  await FileSystem.copyAsync({
    from: processed.uri,
    to: destinationUri,
  });

  const info = await FileSystem.getInfoAsync(destinationUri);
  const sizeBytes = info.exists && 'size' in info && typeof info.size === 'number'
    ? info.size
    : options.hdQuality
      ? 1_400_000
      : 145_000;

  return {
    relativePath,
    sizeBytes,
    sizeLabel: formatFileSizeLabel(sizeBytes, options.hdQuality),
    qualityMode: options.hdQuality ? 'hd_original' : 'webp_saver',
  };
}

export async function copyBundledSampleToLocal(
  assetModule: number,
  spaceId: string,
  photoId: string,
  hdQuality: boolean
): Promise<SavedPhotoResult> {
  await ensurePhotoDir(spaceId);
  const asset = Asset.fromModule(assetModule);
  await asset.downloadAsync();
  const sourceUri = asset.localUri ?? asset.uri;

  const relativePath = `${PHOTOS_SUBDIR}/${spaceId}/${photoId}.webp`;
  const destinationUri = resolvePhotoUri(relativePath);
  await FileSystem.copyAsync({
    from: sourceUri,
    to: destinationUri,
  });

  const info = await FileSystem.getInfoAsync(destinationUri);
  const sizeBytes = info.exists && 'size' in info && typeof info.size === 'number'
    ? info.size
    : 45_000;

  return {
    relativePath,
    sizeBytes,
    sizeLabel: formatFileSizeLabel(sizeBytes, hdQuality),
    qualityMode: hdQuality ? 'hd_original' : 'webp_saver',
  };
}

export async function deleteLocalPhoto(relativePath: string): Promise<void> {
  if (!relativePath) return;
  try {
    const uri = resolvePhotoUri(relativePath);
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
  } catch {
    // Ignore cleanup errors on already-removed files
  }
}

export async function deleteSpacePhotoDir(spaceId: string): Promise<void> {
  if (!spaceId) return;
  try {
    const dirUri = `${ROOT_DIR}${PHOTOS_SUBDIR}/${spaceId}/`;
    const info = await FileSystem.getInfoAsync(dirUri);
    if (info.exists) {
      await FileSystem.deleteAsync(dirUri, { idempotent: true });
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function deleteAllLocalPhotos(): Promise<void> {
  try {
    const photosRoot = `${ROOT_DIR}${PHOTOS_SUBDIR}/`;
    const info = await FileSystem.getInfoAsync(photosRoot);
    if (info.exists) {
      await FileSystem.deleteAsync(photosRoot, { idempotent: true });
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function getPhotoThumbnailDataUri(relativePath: string): Promise<string | null> {
  try {
    const uri = resolvePhotoUri(relativePath);
    const resized = await manipulateAsync(
      uri,
      [{ resize: { width: 96 } }],
      { compress: 0.7, format: SaveFormat.JPEG, base64: true }
    );
    if (!resized.base64) return null;
    return `data:image/jpeg;base64,${resized.base64}`;
  } catch {
    return null;
  }
}

export async function getPhotoBase64ForPdf(relativePath: string): Promise<string | null> {
  const uri = resolvePhotoUri(relativePath);
  if (!uri) return null;
  try {
    const resized = await manipulateAsync(
      uri,
      [{ resize: { width: 320 } }],
      { compress: 0.72, format: SaveFormat.JPEG, base64: true }
    );
    if (resized.base64) {
      return `data:image/jpeg;base64,${resized.base64}`;
    }
  } catch {
    // Fallback below to direct base64 read
  }
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) return null;
    const rawBase64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    if (!rawBase64) return null;
    const mime = uri.endsWith('.webp')
      ? 'image/webp'
      : uri.endsWith('.png')
        ? 'image/png'
        : 'image/jpeg';
    return `data:${mime};base64,${rawBase64}`;
  } catch {
    return null;
  }
}

export async function calculateLocalPhotosStorageBytes(): Promise<number> {
  try {
    const photosRoot = `${ROOT_DIR}${PHOTOS_SUBDIR}/`;
    const rootInfo = await FileSystem.getInfoAsync(photosRoot);
    if (!rootInfo.exists) return 0;

    let total = 0;
    const spaceDirs = await FileSystem.readDirectoryAsync(photosRoot);
    for (const dir of spaceDirs) {
      const spaceUri = `${photosRoot}${dir}/`;
      const spaceInfo = await FileSystem.getInfoAsync(spaceUri);
      if (!spaceInfo.exists || !spaceInfo.isDirectory) continue;
      const files = await FileSystem.readDirectoryAsync(spaceUri);
      for (const file of files) {
        const fInfo = await FileSystem.getInfoAsync(`${spaceUri}${file}`);
        if (fInfo.exists && 'size' in fInfo && typeof fInfo.size === 'number') {
          total += fInfo.size;
        }
      }
    }
    return total;
  } catch {
    return 0;
  }
}
