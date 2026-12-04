import { NativeModules, Platform } from 'react-native';
import * as MediaLibrary from 'expo-media-library/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import type { ViewShotRef } from 'react-native-view-shot';

import {
  getPhotoBase64ForPdf,
  resolvePhotoUri,
} from '@/services/fileStorage.service';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import {
  formatIndonesianDate,
  formatMonthYearLabel,
  getMonthPrefix,
} from '@/utils/date.utils';
import { scorePhotoForRecap } from '@/utils/face.utils';
import type { PapPhoto, Space } from '@/types/domain.types';

interface KalaExportNativeModule {
  renderCollagePoster?: (
    payloadJson: string,
    saveToGallery: boolean
  ) => Promise<{ uri: string; savedToGallery: boolean }>;
  renderPolaroidCard?: (
    payloadJson: string,
    saveToGallery: boolean
  ) => Promise<{ uri: string; savedToGallery: boolean }>;
  exportMonthlyPdf?: (payloadJson: string) => Promise<string>;
}

const nativeExport = NativeModules.KalaExport as KalaExportNativeModule | undefined;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hasLocalPhotoFile(photo: PapPhoto): boolean {
  return Boolean(photo.localPath && photo.localPath.trim().length > 0);
}

function selectRecapPhotos(spacePhotos: PapPhoto[], year: number, month: number): PapPhoto[] {
  const available = spacePhotos.filter(hasLocalPhotoFile);
  const prefix = getMonthPrefix(year, month);
  const monthPhotos = available.filter((p) => p.dateKey.startsWith(prefix));
  const base = monthPhotos.length > 0 ? monthPhotos : available;
  return [...base].sort((a, b) => scorePhotoForRecap(b) - scorePhotoForRecap(a));
}

async function saveUriToGalleryFallback(uri: string): Promise<{ ok: boolean; reason?: string }> {
  const permission = await MediaLibrary.requestPermissionsAsync(true);
  if (!permission.granted) {
    return { ok: false, reason: 'Izin galeri diperlukan untuk menyimpan gambar.' };
  }
  await MediaLibrary.saveToLibraryAsync(uri);
  return { ok: true };
}

export interface CollageExportParams {
  space: Space;
  year: number;
  month: number;
  photos: PapPhoto[];
  darkMode: boolean;
  viewRef: RefObject<ViewShotRef | null>;
  preferViewShot?: boolean;
}

export async function saveCollagePosterToGallery(
  params: CollageExportParams
): Promise<{ ok: boolean; reason?: string }> {
  const ranked = selectRecapPhotos(params.photos, params.year, params.month).slice(0, 6);
  if (ranked.length === 0) {
    return { ok: false, reason: 'Belum ada foto lokal yang siap diekspor. Tunggu unduhan selesai.' };
  }
  const theme = getSpaceThemePreset(params.space.themeId);
  const monthLabel = formatMonthYearLabel(params.year, params.month);

  if (params.preferViewShot && params.viewRef.current) {
    const uri = await params.viewRef.current.capture();
    return saveUriToGalleryFallback(uri);
  }

  if (Platform.OS === 'android' && nativeExport?.renderCollagePoster) {
    const payload = {
      spaceName: params.space.name,
      monthLabel,
      accentColor: theme.accent,
      streakDays: params.space.streakDays,
      darkMode: params.darkMode,
      photos: ranked.map((p) => ({
        path: resolvePhotoUri(p.localPath),
        focalX: p.focalX ?? 0.5,
        focalY: p.focalY ?? 0.5,
        dateLabel: `${p.dateKey.slice(8, 10)}/${p.dateKey.slice(5, 7)}`,
        special: p.special,
      })),
    };
    const res = await nativeExport.renderCollagePoster(JSON.stringify(payload), true);
    if (res.savedToGallery) {
      return { ok: true };
    }
    return saveUriToGalleryFallback(res.uri);
  }

  if (!params.viewRef.current) {
    return { ok: false, reason: 'Pratinjau kolase belum siap.' };
  }
  const uri = await params.viewRef.current.capture();
  return saveUriToGalleryFallback(uri);
}

export async function shareCollagePoster(
  params: CollageExportParams
): Promise<{ ok: boolean; reason?: string }> {
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    return { ok: false, reason: 'Fitur berbagi tidak tersedia di perangkat ini.' };
  }

  const ranked = selectRecapPhotos(params.photos, params.year, params.month).slice(0, 6);
  if (ranked.length === 0) {
    return { ok: false, reason: 'Belum ada foto lokal yang siap diekspor. Tunggu unduhan selesai.' };
  }
  const theme = getSpaceThemePreset(params.space.themeId);
  const monthLabel = formatMonthYearLabel(params.year, params.month);

  let uri: string;
  if (params.preferViewShot && params.viewRef.current) {
    uri = await params.viewRef.current.capture();
  } else if (Platform.OS === 'android' && nativeExport?.renderCollagePoster) {
    const payload = {
      spaceName: params.space.name,
      monthLabel,
      accentColor: theme.accent,
      streakDays: params.space.streakDays,
      darkMode: params.darkMode,
      photos: ranked.map((p) => ({
        path: resolvePhotoUri(p.localPath),
        focalX: p.focalX ?? 0.5,
        focalY: p.focalY ?? 0.5,
        dateLabel: `${p.dateKey.slice(8, 10)}/${p.dateKey.slice(5, 7)}`,
        special: p.special,
      })),
    };
    const res = await nativeExport.renderCollagePoster(JSON.stringify(payload), false);
    uri = res.uri;
  } else if (params.viewRef.current) {
    uri = await params.viewRef.current.capture();
  } else {
    return { ok: false, reason: 'Pratinjau kolase belum siap.' };
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'image/png',
    dialogTitle: `Poster ${params.space.name} · ${monthLabel}`,
  });
  return { ok: true };
}

export interface PolaroidCardParams {
  photo: PapPhoto;
  space: Space;
  viewRef: RefObject<ViewShotRef | null>;
}

export async function saveOriginalPhotoToGallery(
  photo: PapPhoto
): Promise<{ ok: boolean; reason?: string }> {
  if (!hasLocalPhotoFile(photo)) {
    return { ok: false, reason: 'Foto masih diunduh, tunggu sebentar lalu coba lagi.' };
  }
  return saveUriToGalleryFallback(resolvePhotoUri(photo.localPath));
}

export async function savePhotoCardToGallery(
  params: PolaroidCardParams
): Promise<{ ok: boolean; reason?: string }> {
  if (!hasLocalPhotoFile(params.photo)) {
    return { ok: false, reason: 'Foto masih diunduh, tunggu sebentar lalu coba lagi.' };
  }
  const theme = getSpaceThemePreset(params.space.themeId);

  if (Platform.OS === 'android' && nativeExport?.renderPolaroidCard) {
    const payload = {
      spaceName: params.space.name,
      dateLabel: formatIndonesianDate(params.photo.dateKey),
      locationName: params.photo.location?.name ?? '',
      caption: params.photo.caption || 'PAP harian',
      accentColor: theme.accent,
      path: resolvePhotoUri(params.photo.localPath),
      focalX: params.photo.focalX ?? 0.5,
      focalY: params.photo.focalY ?? 0.5,
    };
    const res = await nativeExport.renderPolaroidCard(JSON.stringify(payload), true);
    if (res.savedToGallery) {
      return { ok: true };
    }
    return saveUriToGalleryFallback(res.uri);
  }

  if (!params.viewRef.current) {
    return { ok: false, reason: 'Kartu foto belum siap.' };
  }
  const uri = await params.viewRef.current.capture();
  return saveUriToGalleryFallback(uri);
}

export async function sharePhotoCardImage(
  params: PolaroidCardParams
): Promise<{ ok: boolean; reason?: string }> {
  if (!hasLocalPhotoFile(params.photo)) {
    return { ok: false, reason: 'Foto masih diunduh, tunggu sebentar lalu coba lagi.' };
  }
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    return { ok: false, reason: 'Fitur berbagi tidak tersedia di perangkat ini.' };
  }

  const theme = getSpaceThemePreset(params.space.themeId);
  let uri: string;

  if (Platform.OS === 'android' && nativeExport?.renderPolaroidCard) {
    const payload = {
      spaceName: params.space.name,
      dateLabel: formatIndonesianDate(params.photo.dateKey),
      locationName: params.photo.location?.name ?? '',
      caption: params.photo.caption || 'PAP harian',
      accentColor: theme.accent,
      path: resolvePhotoUri(params.photo.localPath),
      focalX: params.photo.focalX ?? 0.5,
      focalY: params.photo.focalY ?? 0.5,
    };
    const res = await nativeExport.renderPolaroidCard(JSON.stringify(payload), false);
    uri = res.uri;
  } else if (params.viewRef.current) {
    uri = await params.viewRef.current.capture();
  } else {
    return { ok: false, reason: 'Kartu foto belum siap.' };
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'image/png',
    dialogTitle: `${params.space.name} · Kala`,
  });
  return { ok: true };
}

export async function exportMonthlyCalendarPdf(params: {
  space: Space;
  year: number;
  month: number;
  photos: PapPhoto[];
}): Promise<void> {
  const availablePhotos = params.photos.filter(hasLocalPhotoFile);
  const prefix = getMonthPrefix(params.year, params.month);
  const exactMonth = availablePhotos.filter((p) => p.dateKey.startsWith(prefix));
  const selectedPhotos = (exactMonth.length > 0 ? exactMonth : availablePhotos).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );

  const theme = getSpaceThemePreset(params.space.themeId);
  const monthTitle = formatMonthYearLabel(params.year, params.month);

  if (Platform.OS === 'android' && nativeExport?.exportMonthlyPdf) {
    const payload = {
      spaceName: params.space.name,
      monthLabel: monthTitle,
      accentColor: theme.accent,
      streakDays: params.space.streakDays,
      photos: selectedPhotos.slice(0, 18).map((photo) => ({
        path: resolvePhotoUri(photo.localPath),
        focalX: photo.focalX ?? 0.5,
        focalY: photo.focalY ?? 0.5,
        dateLabel: `${photo.dateKey.slice(8, 10)}/${photo.dateKey.slice(5, 7)}`,
        senderName: photo.senderName,
        caption: photo.caption || 'PAP harian',
        special: photo.special,
      })),
    };
    const pdfUri = await nativeExport.exportMonthlyPdf(JSON.stringify(payload));
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(pdfUri, {
        mimeType: 'application/pdf',
        dialogTitle: `Ekspor Kalender ${monthTitle}`,
      });
    }
    return;
  }

  const cardsHtml = await Promise.all(
    selectedPhotos.slice(0, 18).map(async (photo) => {
      const dataUri = await getPhotoBase64ForPdf(photo.localPath);
      const dayLabel = `${photo.dateKey.slice(8, 10)}/${photo.dateKey.slice(5, 7)}`;
      const posX = Math.round((photo.focalX ?? 0.5) * 100);
      const posY = Math.round((photo.focalY ?? 0.5) * 100);
      return `
        <div class="card">
          ${dataUri ? `<img src="${dataUri}" style="object-position: ${posX}% ${posY}%;" />` : `<div class="placeholder"></div>`}
          <div class="meta">
            <span class="day">${dayLabel}${photo.special ? ' ✨' : ''}</span>
            <span class="sender">${escapeHtml(photo.senderName)}</span>
          </div>
          <div class="caption">${escapeHtml(photo.caption || 'PAP harian')}</div>
        </div>
      `;
    })
  );

  const html = `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8" />
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 28px; color: #161618; background: #F8F7F5; }
        .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid ${theme.accent}; padding-bottom: 12px; margin-bottom: 18px; }
        h1 { margin: 0; font-size: 24px; color: #161618; }
        .sub { font-size: 12px; color: #5E5E64; margin-top: 4px; }
        .badge { background: ${theme.accent}; color: #fff; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        .card { background: #fff; border-radius: 14px; overflow: hidden; border: 1px solid #E5E5EA; page-break-inside: avoid; }
        .card img { width: 100%; height: 180px; object-fit: cover; display: block; }
        .placeholder { width: 100%; height: 180px; background: #EAEAE6; }
        .meta { display: flex; justify-content: space-between; padding: 8px 10px 2px; font-size: 11px; font-weight: 700; color: ${theme.accent}; }
        .caption { padding: 2px 10px 10px; font-size: 11px; color: #3A3A3C; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1>${escapeHtml(params.space.name)} · ${escapeHtml(monthTitle)}</h1>
          <div class="sub">Rekap Kalender Visual Kala · ${selectedPhotos.length} PAP tersimpan</div>
        </div>
        <div class="badge">Streak ${params.space.streakDays} hr</div>
      </div>
      <div class="grid">
        ${cardsHtml.join('') || '<p>Belum ada PAP tersimpan di bulan ini.</p>'}
      </div>
    </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Ekspor Kalender ${monthTitle}`,
      UTI: 'com.adobe.pdf',
    });
  }
}
