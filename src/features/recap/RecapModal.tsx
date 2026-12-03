import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import {
  exportMonthlyCalendarPdf,
  saveCollagePosterToGallery,
  shareCollagePoster,
} from '@/services/recapExport.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatMonthYearLabel, getMonthPrefix } from '@/utils/date.utils';
import { getPhotoContentPosition, scorePhotoForRecap } from '@/utils/face.utils';
import type { PapPhoto } from '@/types/domain.types';

const EMPTY_PHOTOS: PapPhoto[] = [];

export function RecapModal() {
  const visible = useAppStore((s) => s.recapOpen);
  const calYear = useAppStore((s) => s.calYear);
  const calMonth = useAppStore((s) => s.calMonth);
  const activeSpaceId = useAppStore((s) => s.activeSpaceId);

  if (!visible) return null;

  return <RecapModalContent key={`${activeSpaceId}-${calYear}-${calMonth}`} />;
}

function RecapModalContent() {
  const { width: windowWidth } = useWindowDimensions();
  const setVisible = useAppStore((s) => s.setRecapOpen);
  const calYear = useAppStore((s) => s.calYear);
  const calMonth = useAppStore((s) => s.calMonth);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const photos = useAppStore((s) => s.photosBySpace[s.activeSpaceId] ?? EMPTY_PHOTOS);
  const showToast = useAppStore((s) => s.showToast);
  const { colors, spaceTheme, darkMode, fonts } = useAppTheme();

  const posterRef = useRef<ViewShotRef>(null);
  const [busy, setBusy] = useState<'poster' | 'share' | 'pdf' | null>(null);

  if (!activeSpace) return null;

  const prefix = getMonthPrefix(calYear, calMonth);
  const monthPhotos = photos.filter((p) => p.dateKey.startsWith(prefix));
  const basePhotos = monthPhotos.length > 0 ? monthPhotos : photos;
  const displayPhotos = [...basePhotos].sort(
    (a, b) => scorePhotoForRecap(b) - scorePhotoForRecap(a)
  );
  const slots = Array.from({ length: 6 }, (_, idx) => displayPhotos[idx] ?? null);
  const monthLabel = formatMonthYearLabel(calYear, calMonth);

  const gridWidth = Math.max(220, Math.min(windowWidth - 76, 420));
  const slotGap = 6;
  const slotW = Math.floor((gridWidth - slotGap * 2) / 3);
  const slotH = Math.round((slotW * 4) / 3);

  const handleSavePoster = async () => {
    setBusy('poster');
    try {
      const res = await saveCollagePosterToGallery({
        space: activeSpace,
        year: calYear,
        month: calMonth,
        photos,
        darkMode,
        viewRef: posterRef,
      });
      if (res.ok) {
        setVisible(false);
        showToast('Poster kolase disimpan ke Galeri (Pictures/Kala)');
      } else {
        showToast(res.reason ?? 'Gagal menyimpan poster');
      }
    } catch {
      showToast('Gagal menyimpan poster ke Galeri');
    } finally {
      setBusy(null);
    }
  };

  const handleSharePoster = async () => {
    setBusy('share');
    try {
      const res = await shareCollagePoster({
        space: activeSpace,
        year: calYear,
        month: calMonth,
        photos,
        darkMode,
        viewRef: posterRef,
      });
      if (!res.ok) {
        showToast(res.reason ?? 'Gagal membagikan poster');
      }
    } catch {
      showToast('Gagal membagikan poster kolase');
    } finally {
      setBusy(null);
    }
  };

  const handleExportPdf = async () => {
    setBusy('pdf');
    try {
      await exportMonthlyCalendarPdf({
        space: activeSpace,
        year: calYear,
        month: calMonth,
        photos,
      });
      setVisible(false);
      showToast(`PDF Kalender ${monthLabel} siap dibagikan`);
    } catch {
      showToast('Gagal mengekspor PDF kalender');
    } finally {
      setBusy(null);
    }
  };

  return (
    <GlassModalSheet
      visible
      onClose={() => setVisible(false)}
      title={`Rekap ${monthLabel}`}
      subtitle={`${activeSpace.name} · Kolase otomatis`}
    >
      <ViewShot ref={posterRef} options={{ format: 'png', quality: 1 }}>
        <View
          collapsable={false}
          style={[
            styles.posterFrame,
            { backgroundColor: colors.inputBg, borderColor: colors.glassBorder },
          ]}
        >
          <View style={styles.posterHeader}>
            <Text style={[styles.posterTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
              {activeSpace.name}
            </Text>
            <Text style={[styles.posterMonth, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
              {monthLabel}
            </Text>
          </View>
          <View style={[styles.collageGrid, { gap: slotGap }]}>
            {slots.map((item, idx) => (
              <View
                key={item ? item.id : `empty-${idx}`}
                style={[
                  styles.collageSlot,
                  {
                    width: slotW,
                    height: slotH,
                    backgroundColor: colors.emptyCellBg,
                  },
                ]}
              >
                {item ? (
                  <Image
                    source={{ uri: resolvePhotoUri(item.localPath) }}
                    style={{ width: slotW, height: slotH }}
                    contentFit="cover"
                    contentPosition={getPhotoContentPosition(item.focalX, item.focalY)}
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View style={styles.emptySlotInner}>
                    <Text style={[styles.emptySlotText, { color: colors.tertiary, fontFamily: fonts.medium }]}>
                      PAP {idx + 1}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>
      </ViewShot>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={handleSavePoster}
          disabled={busy !== null}
          style={[styles.primaryBtn, { backgroundColor: spaceTheme.accent }]}
        >
          {busy === 'poster' ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={[styles.primaryBtnText, { fontFamily: fonts.bold }]}>
              Simpan Poster
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleSharePoster}
          disabled={busy !== null}
          style={[
            styles.secondaryBtn,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
        >
          {busy === 'share' ? (
            <ActivityIndicator color={colors.ink} size="small" />
          ) : (
            <Text style={[styles.secondaryBtnText, { color: colors.ink, fontFamily: fonts.bold }]}>
              Bagikan
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleExportPdf}
          disabled={busy !== null}
          style={[
            styles.secondaryBtn,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
        >
          {busy === 'pdf' ? (
            <ActivityIndicator color={colors.ink} size="small" />
          ) : (
            <Text style={[styles.secondaryBtnText, { color: colors.ink, fontFamily: fonts.bold }]}>
              Ekspor PDF
            </Text>
          )}
        </Pressable>
      </View>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  posterFrame: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 10,
    marginBottom: 14,
  },
  posterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  posterTitle: {
    fontSize: 13.5,
  },
  posterMonth: {
    fontSize: 12,
  },
  collageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  collageSlot: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  emptySlotInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlotText: {
    fontSize: 10.5,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1.25,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  secondaryBtn: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
  },
});
