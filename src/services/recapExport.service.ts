import * as MediaLibrary from 'expo-media-library/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import type { ViewShotRef } from 'react-native-view-shot';

import { getPhotoBase64ForPdf } from '@/services/fileStorage.service';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { formatMonthYearLabel, getMonthPrefix } from '@/utils/date.utils';
import type { PapPhoto, Space } from '@/types/domain.types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function saveCollagePosterToGallery(
  viewRef: RefObject<ViewShotRef | null>
): Promise<{ ok: boolean; reason?: string }> {
  if (!viewRef.current) {
    return { ok: false, reason: 'Pratinjau kolase belum siap.' };
  }

  const permission = await MediaLibrary.requestPermissionsAsync();
  if (!permission.granted) {
    return { ok: false, reason: 'Izin galeri diperlukan untuk menyimpan poster.' };
  }

  const uri = await viewRef.current.capture();

  await MediaLibrary.saveToLibraryAsync(uri);
  return { ok: true };
}

export async function exportMonthlyCalendarPdf(params: {
  space: Space;
  year: number;
  month: number;
  photos: PapPhoto[];
}): Promise<void> {
  const prefix = getMonthPrefix(params.year, params.month);
  const monthPhotos = params.photos
    .filter((p) => p.dateKey.startsWith(prefix))
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  const theme = getSpaceThemePreset(params.space.themeId);
  const monthTitle = formatMonthYearLabel(params.year, params.month);

  const cardsHtml = await Promise.all(
    monthPhotos.slice(0, 18).map(async (photo) => {
      const dataUri = await getPhotoBase64ForPdf(photo.localPath);
      const dayLabel = `${photo.dateKey.slice(8, 10)}/${photo.dateKey.slice(5, 7)}`;
      return `
        <div class="card">
          ${dataUri ? `<img src="${dataUri}" />` : `<div class="placeholder"></div>`}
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
          <div class="sub">Rekap Kalender Visual Kala · ${monthPhotos.length} PAP tersimpan</div>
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
