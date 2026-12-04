import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { FilterChip } from '@/components/ui/FilterChip';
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
import { triggerHaptic } from '@/utils/haptics.utils';
import type { PapPhoto } from '@/types/domain.types';

const EMPTY_PHOTOS: PapPhoto[] = [];

type CollageTemplateId = 'classic' | 'editorial' | 'polaroid' | 'film';
type CollagePaletteId = 'theme' | 'cream' | 'cinema';

const TEMPLATE_OPTIONS: { id: CollageTemplateId; label: string }[] = [
  { id: 'classic', label: 'Grid 3×2' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'polaroid', label: 'Scrapbook' },
  { id: 'film', label: 'Film 35mm' },
];

const PALETTE_OPTIONS: { id: CollagePaletteId; label: string }[] = [
  { id: 'theme', label: 'Tema Ruang' },
  { id: 'cream', label: 'Krem Hangat' },
  { id: 'cinema', label: 'Gelap Sinematik' },
];

const POLAROID_TILTS = ['-2.6deg', '2.4deg', '2.8deg', '-2.2deg'] as const;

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
  const [templateId, setTemplateId] = useState<CollageTemplateId>('classic');
  const [paletteId, setPaletteId] = useState<CollagePaletteId>('theme');
  const [slotOrderIds, setSlotOrderIds] = useState<string[] | null>(null);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);

  const prefix = getMonthPrefix(calYear, calMonth);
  const rankedPhotos = useMemo(() => {
    const localOnly = photos.filter((p) => Boolean(p.localPath && p.localPath.trim().length > 0));
    const monthPhotos = localOnly.filter((p) => p.dateKey.startsWith(prefix));
    const base = monthPhotos.length > 0 ? monthPhotos : localOnly;
    return [...base].sort((a, b) => scorePhotoForRecap(b) - scorePhotoForRecap(a)).slice(0, 6);
  }, [photos, prefix]);

  const orderedPhotos = useMemo(() => {
    if (!slotOrderIds) return rankedPhotos;
    const byId = new Map(rankedPhotos.map((p) => [p.id, p]));
    const mapped = slotOrderIds
      .map((id) => byId.get(id))
      .filter((p): p is PapPhoto => Boolean(p));
    for (const p of rankedPhotos) {
      if (!mapped.some((m) => m.id === p.id)) mapped.push(p);
    }
    return mapped.slice(0, 6);
  }, [rankedPhotos, slotOrderIds]);

  if (!activeSpace) return null;

  const monthLabel = formatMonthYearLabel(calYear, calMonth);
  const gridWidth = Math.max(220, Math.min(windowWidth - 76, 420));
  const slotGap = 6;
  const slotW = Math.floor((gridWidth - slotGap * 2) / 3);
  const slotH = Math.round((slotW * 4) / 3);

  const paletteStyle =
    templateId === 'film' || paletteId === 'cinema'
      ? {
          bg: '#16161A',
          border: 'rgba(255, 255, 255, 0.16)',
          title: '#FFFFFF',
          accent: templateId === 'film' ? '#F59E0B' : spaceTheme.accent,
          sub: 'rgba(255, 255, 255, 0.72)',
          cellBg: '#242429',
        }
      : paletteId === 'cream'
        ? {
            bg: '#FBF6EE',
            border: '#E7DAC6',
            title: '#241E1A',
            accent: spaceTheme.accent,
            sub: '#6F6256',
            cellBg: '#EFE5D6',
          }
        : {
            bg: spaceTheme.tint,
            border: spaceTheme.ring,
            title: colors.ink,
            accent: spaceTheme.accent,
            sub: colors.secondary,
            cellBg: colors.emptyCellBg,
          };

  const handleTapSlot = (idx: number) => {
    if (orderedPhotos.length < 2) return;
    triggerHaptic('selection');
    if (selectedSlotIdx === null) {
      setSelectedSlotIdx(idx);
      return;
    }
    if (selectedSlotIdx === idx) {
      setSelectedSlotIdx(null);
      return;
    }
    const nextIds = orderedPhotos.map((p) => p.id);
    if (idx < nextIds.length && selectedSlotIdx < nextIds.length) {
      const tmp = nextIds[selectedSlotIdx]!;
      nextIds[selectedSlotIdx] = nextIds[idx]!;
      nextIds[idx] = tmp;
      setSlotOrderIds(nextIds);
    }
    setSelectedSlotIdx(null);
  };

  const handleSavePoster = async () => {
    setSelectedSlotIdx(null);
    setBusy('poster');
    try {
      const res = await saveCollagePosterToGallery({
        space: activeSpace,
        year: calYear,
        month: calMonth,
        photos,
        darkMode,
        viewRef: posterRef,
        preferViewShot: true,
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
    setSelectedSlotIdx(null);
    setBusy('share');
    try {
      const res = await shareCollagePoster({
        space: activeSpace,
        year: calYear,
        month: calMonth,
        photos,
        darkMode,
        viewRef: posterRef,
        preferViewShot: true,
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

  const renderSlotPhoto = (
    item: PapPhoto | null,
    idx: number,
    widthPx: number,
    heightPx: number,
    borderRadius = 10
  ) => {
    const isSelected = selectedSlotIdx === idx;
    return (
      <Pressable
        key={item ? `${item.id}-${idx}` : `empty-${idx}`}
        onPress={() => item && handleTapSlot(idx)}
        style={[
          styles.collageSlot,
          {
            width: widthPx,
            height: heightPx,
            borderRadius,
            backgroundColor: paletteStyle.cellBg,
          },
          isSelected && { borderWidth: 2.5, borderColor: paletteStyle.accent },
        ]}
      >
        {item ? (
          <>
            <Image
              source={{ uri: resolvePhotoUri(item.localPath) }}
              style={{ width: widthPx, height: heightPx }}
              contentFit="cover"
              contentPosition={getPhotoContentPosition(item.focalX, item.focalY)}
              cachePolicy="memory-disk"
            />
            <View style={styles.slotDateBadge}>
              <Text style={[styles.slotDateText, { fontFamily: fonts.bold }]}>
                {`${item.dateKey.slice(8, 10)}/${item.dateKey.slice(5, 7)}`}
                {item.special ? ' ✨' : ''}
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.emptySlotInner}>
            <Text style={[styles.emptySlotText, { color: paletteStyle.sub, fontFamily: fonts.medium }]}>
              PAP {idx + 1}
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  const renderPosterBody = () => {
    if (templateId === 'editorial') {
      const heroW = Math.floor(gridWidth * 0.52);
      const sideColW = Math.floor((gridWidth - heroW - 12) / 2);
      const sideH = Math.round(sideColW * 1.15);
      const heroH = sideH * 2 + 6;
      return (
        <View style={styles.editorialWrap}>
          <View style={styles.editorialTopRow}>
            {renderSlotPhoto(orderedPhotos[0] ?? null, 0, heroW, heroH, 12)}
            <View style={[styles.editorialRightGrid, { width: sideColW * 2 + 6 }]}>
              {[1, 2, 3, 4].map((slotIdx) =>
                renderSlotPhoto(orderedPhotos[slotIdx] ?? null, slotIdx, sideColW, sideH, 9)
              )}
            </View>
          </View>
          <View style={styles.editorialFooter}>
            <View>
              <Text style={[styles.editorialIssue, { color: paletteStyle.accent, fontFamily: fonts.bold }]}>
                EDISI {monthLabel.toUpperCase()}
              </Text>
              <Text style={[styles.editorialSpace, { color: paletteStyle.title, fontFamily: fonts.extraBold }]}>
                {activeSpace.name}
              </Text>
            </View>
            <View style={[styles.streakTag, { backgroundColor: paletteStyle.accent }]}>
              <Text style={[styles.streakTagText, { fontFamily: fonts.bold }]}>
                🔥 {activeSpace.streakDays} hr
              </Text>
            </View>
          </View>
        </View>
      );
    }

    if (templateId === 'polaroid') {
      const cardW = Math.floor((gridWidth - 14) / 2);
      const photoW = cardW - 12;
      const photoH = Math.round(photoW * 1.02);
      return (
        <View style={styles.polaroidGrid}>
          {[0, 1, 2, 3].map((idx) => {
            const item = orderedPhotos[idx] ?? null;
            const tilt = POLAROID_TILTS[idx % POLAROID_TILTS.length]!;
            const isSelected = selectedSlotIdx === idx;
            return (
              <Pressable
                key={item ? `${item.id}-pol-${idx}` : `pol-empty-${idx}`}
                onPress={() => item && handleTapSlot(idx)}
                style={[
                  styles.polaroidCard,
                  {
                    width: cardW,
                    transform: [{ rotate: tilt }],
                    borderColor: isSelected ? paletteStyle.accent : 'rgba(0,0,0,0.08)',
                    borderWidth: isSelected ? 2 : 1,
                  },
                ]}
              >
                <View style={[styles.polaroidTape, { backgroundColor: `${paletteStyle.accent}44` }]} />
                <View style={[styles.polaroidImgBox, { width: photoW, height: photoH }]}>
                  {item ? (
                    <Image
                      source={{ uri: resolvePhotoUri(item.localPath) }}
                      style={{ width: photoW, height: photoH }}
                      contentFit="cover"
                      contentPosition={getPhotoContentPosition(item.focalX, item.focalY)}
                      cachePolicy="memory-disk"
                    />
                  ) : (
                    <View style={[styles.emptySlotInner, { backgroundColor: '#ECECE8' }]}>
                      <Text style={[styles.emptySlotText, { color: '#8E8E93', fontFamily: fonts.medium }]}>
                        PAP {idx + 1}
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  style={[styles.polaroidLabel, { color: '#27272A', fontFamily: fonts.semiBold }]}
                >
                  {item ? `${item.dateKey.slice(8, 10)}/${item.dateKey.slice(5, 7)} · ${item.caption || 'PAP'}` : 'Kenangan'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      );
    }

    if (templateId === 'film') {
      const frameW = Math.floor((gridWidth - 10) / 2);
      const frameH = Math.round(frameW * 1.12);
      const holes = Array.from({ length: 12 }, (_, i) => i);
      return (
        <View style={styles.filmStripBox}>
          <View style={styles.sprocketRow}>
            {holes.map((h) => (
              <View key={`top-${h}`} style={styles.sprocketHole} />
            ))}
          </View>
          <View style={styles.filmGrid}>
            {[0, 1, 2, 3].map((idx) => {
              const item = orderedPhotos[idx] ?? null;
              const isSelected = selectedSlotIdx === idx;
              return (
                <Pressable
                  key={item ? `${item.id}-film-${idx}` : `film-empty-${idx}`}
                  onPress={() => item && handleTapSlot(idx)}
                  style={[
                    styles.filmFrame,
                    { width: frameW, height: frameH },
                    isSelected && { borderWidth: 2, borderColor: '#F59E0B' },
                  ]}
                >
                  {item ? (
                    <>
                      <Image
                        source={{ uri: resolvePhotoUri(item.localPath) }}
                        style={{ width: frameW, height: frameH }}
                        contentFit="cover"
                        contentPosition={getPhotoContentPosition(item.focalX, item.focalY)}
                        cachePolicy="memory-disk"
                      />
                      <Text style={[styles.filmStamp, { fontFamily: fonts.bold }]}>
                        {`${item.dateKey.slice(8, 10)}.${item.dateKey.slice(5, 7)}.${item.dateKey.slice(2, 4)}`}
                      </Text>
                    </>
                  ) : (
                    <View style={styles.emptySlotInner}>
                      <Text style={[styles.emptySlotText, { color: '#71717A', fontFamily: fonts.medium }]}>
                        FRAME {idx + 1}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          <View style={styles.sprocketRow}>
            {holes.map((h) => (
              <View key={`bot-${h}`} style={styles.sprocketHole} />
            ))}
          </View>
          <Text style={[styles.filmCode, { fontFamily: fonts.bold }]}>
            KALA 400 · {monthLabel.toUpperCase()} · {activeSpace.streakDays}D STREAK
          </Text>
        </View>
      );
    }

    return (
      <View style={[styles.collageGrid, { gap: slotGap }]}>
        {Array.from({ length: 6 }, (_, idx) =>
          renderSlotPhoto(orderedPhotos[idx] ?? null, idx, slotW, slotH, 10)
        )}
      </View>
    );
  };

  return (
    <GlassModalSheet
      visible
      onClose={() => setVisible(false)}
      title={`Rekap ${monthLabel}`}
      subtitle={`${activeSpace.name} · ${rankedPhotos.length} momen terpilih`}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {TEMPLATE_OPTIONS.map((tpl) => (
          <FilterChip
            key={tpl.id}
            label={tpl.label}
            active={templateId === tpl.id}
            compact
            onPress={() => {
              setSelectedSlotIdx(null);
              setTemplateId(tpl.id);
            }}
          />
        ))}
      </ScrollView>

      {templateId !== 'film' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {PALETTE_OPTIONS.map((pal) => (
            <FilterChip
              key={pal.id}
              label={pal.label}
              active={paletteId === pal.id}
              compact
              onPress={() => setPaletteId(pal.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      <ViewShot ref={posterRef} options={{ format: 'png', quality: 1 }}>
        <View
          collapsable={false}
          style={[
            styles.posterFrame,
            { backgroundColor: paletteStyle.bg, borderColor: paletteStyle.border },
          ]}
        >
          {templateId !== 'editorial' && templateId !== 'film' ? (
            <View style={styles.posterHeader}>
              <Text style={[styles.posterTitle, { color: paletteStyle.title, fontFamily: fonts.bold }]}>
                {activeSpace.name}
              </Text>
              <Text style={[styles.posterMonth, { color: paletteStyle.accent, fontFamily: fonts.bold }]}>
                {monthLabel} · 🔥 {activeSpace.streakDays} hr
              </Text>
            </View>
          ) : null}

          {renderPosterBody()}
        </View>
      </ViewShot>

      {orderedPhotos.length >= 2 ? (
        <Text style={[styles.swapHint, { color: colors.secondary, fontFamily: fonts.medium }]}>
          {selectedSlotIdx !== null
            ? `Pilih foto lain untuk ditukar dengan slot #${selectedSlotIdx + 1}`
            : 'Tip: Ketuk 2 foto pada kolase untuk menukar urutannya'}
        </Text>
      ) : null}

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
  chipsRow: {
    gap: 6,
    paddingBottom: 8,
  },
  posterFrame: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 10,
    marginBottom: 8,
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
    fontSize: 11.5,
  },
  collageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  collageSlot: {
    overflow: 'hidden',
    position: 'relative',
  },
  slotDateBadge: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    backgroundColor: 'rgba(18, 18, 22, 0.65)',
  },
  slotDateText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontVariant: ['tabular-nums'],
  },
  editorialWrap: {
    gap: 10,
  },
  editorialTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 6,
  },
  editorialRightGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  editorialFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 2,
  },
  editorialIssue: {
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  editorialSpace: {
    fontSize: 17,
    letterSpacing: -0.3,
  },
  streakTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  streakTagText: {
    color: '#FFFFFF',
    fontSize: 11,
  },
  polaroidGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
  },
  polaroidCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    padding: 6,
    paddingBottom: 9,
    position: 'relative',
  },
  polaroidTape: {
    position: 'absolute',
    top: -4,
    alignSelf: 'center',
    width: 34,
    height: 10,
    borderRadius: 2,
    zIndex: 2,
  },
  polaroidImgBox: {
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#EAEAE6',
  },
  polaroidLabel: {
    fontSize: 10,
    marginTop: 5,
    textAlign: 'center',
  },
  filmStripBox: {
    gap: 8,
  },
  sprocketRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sprocketHole: {
    width: 11,
    height: 7,
    borderRadius: 2,
    backgroundColor: '#32323A',
  },
  filmGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  filmFrame: {
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#242429',
    position: 'relative',
  },
  filmStamp: {
    position: 'absolute',
    right: 5,
    bottom: 4,
    color: '#F59E0B',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  filmCode: {
    textAlign: 'center',
    color: '#F59E0B',
    fontSize: 10,
    letterSpacing: 1.3,
  },
  emptySlotInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlotText: {
    fontSize: 10.5,
  },
  swapHint: {
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 10,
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
