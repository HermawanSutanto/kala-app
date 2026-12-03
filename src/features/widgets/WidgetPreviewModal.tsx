import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { computeDaysLeft } from '@/utils/date.utils';
import type { ImportantDate, PapPhoto } from '@/types/domain.types';

const EMPTY_PHOTOS: PapPhoto[] = [];
const EMPTY_DATES: ImportantDate[] = [];

export function WidgetPreviewModal() {
  const visible = useAppStore((s) => s.widgetPreviewOpen);
  const setVisible = useAppStore((s) => s.setWidgetPreviewOpen);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const showToast = useAppStore((s) => s.showToast);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const photos = useAppStore((s) => s.photosBySpace[s.activeSpaceId] ?? EMPTY_PHOTOS);
  const dates = useAppStore((s) => s.datesBySpace[s.activeSpaceId] ?? EMPTY_DATES);
  const { spaceTheme, fonts } = useAppTheme();

  if (!activeSpace) return null;

  const latest = [...photos].sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))[0];
  const upcoming = dates
    .map((d) => ({ item: d, daysLeft: computeDaysLeft(d.dateIso) }))
    .filter((x) => x.daysLeft > 0)
    .sort((a, b) => a.daysLeft - b.daysLeft)[0];

  const handleTapWidget = () => {
    setVisible(false);
    setActiveTab('calendar');
    showToast(`Dibuka dari Widget · ${activeSpace.name}`);
  };

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title="Pratinjau Home Widget"
      subtitle="Gaya Liquid Glass 2×2 & 4×2 untuk Layar Utama Android"
    >
      <LinearGradient
        colors={['#1E2A38', '#3F4E56', '#7C6E63']}
        style={styles.wallpaperStage}
      >
        <View style={styles.topRow}>
          <View style={styles.smallBlock}>
            <Pressable onPress={handleTapWidget} style={styles.widgetSmall}>
              {latest ? (
                <Image
                  source={{ uri: resolvePhotoUri(latest.localPath) }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
              ) : null}
              <LinearGradient
                colors={['rgba(0,0,0,0.42)', 'transparent', 'rgba(0,0,0,0.75)']}
                style={styles.smallOverlay}
              >
                <View style={styles.smallBadge}>
                  <Text numberOfLines={1} style={[styles.smallBadgeText, { fontFamily: fonts.bold }]}>
                    {activeSpace.name}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.smallSender, { fontFamily: fonts.bold }]}>
                    {latest?.senderName ?? 'Kamu'}
                  </Text>
                  <Text style={[styles.smallStreak, { fontFamily: fonts.medium }]}>
                    Streak {activeSpace.streakDays} hari
                  </Text>
                </View>
              </LinearGradient>
            </Pressable>
            <Text style={[styles.widgetLabel, { fontFamily: fonts.medium }]}>
              Kala · Glass 2×2
            </Text>
          </View>

          <View style={styles.mockApps}>
            {['23', 'Foto', 'Kala', 'Catatan'].map((lbl, idx) => (
              <View key={lbl} style={styles.mockAppItem}>
                <View
                  style={[
                    styles.mockTile,
                    idx === 2 && { backgroundColor: spaceTheme.accent },
                  ]}
                >
                  <Text style={[styles.mockTileText, { fontFamily: fonts.bold }]}>
                    {lbl}
                  </Text>
                </View>
                <Text style={[styles.mockAppName, { fontFamily: fonts.medium }]}>
                  {lbl === '23' ? 'Kalender' : lbl}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Pressable onPress={handleTapWidget} style={styles.widgetMedium}>
          <View style={styles.mediumLeft}>
            {latest ? (
              <Image
                source={{ uri: resolvePhotoUri(latest.localPath) }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            ) : null}
          </View>
          <View style={styles.mediumRight}>
            <View>
              <View style={styles.mediumSpaceRow}>
                <View style={[styles.dot, { backgroundColor: spaceTheme.accent }]} />
                <Text numberOfLines={1} style={[styles.mediumSpaceName, { fontFamily: fonts.bold }]}>
                  {activeSpace.name}
                </Text>
              </View>
              <Text numberOfLines={2} style={[styles.mediumCaption, { fontFamily: fonts.semiBold }]}>
                {latest?.caption ?? 'Belum ada PAP hari ini'}
              </Text>
            </View>
            <View style={styles.mediumFooter}>
              <Text numberOfLines={1} style={[styles.mediumFooterTitle, { fontFamily: fonts.medium }]}>
                {upcoming ? upcoming.item.title : 'Streak aktif'}
              </Text>
              <Text style={[styles.mediumFooterVal, { fontFamily: fonts.bold }]}>
                {upcoming ? `H-${upcoming.daysLeft}` : `${activeSpace.streakDays} hr`}
              </Text>
            </View>
          </View>
        </Pressable>
        <Text style={[styles.widgetLabel, { fontFamily: fonts.medium }]}>
          Kala · Widget 4×2 (Ketuk untuk kembali ke Kalender)
        </Text>
      </LinearGradient>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  wallpaperStage: {
    borderRadius: 24,
    padding: 16,
  },
  topRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 14,
  },
  smallBlock: {
    flex: 1,
  },
  widgetSmall: {
    aspectRatio: 1,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  smallOverlay: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
  },
  smallBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  smallBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
  },
  smallSender: {
    color: '#FFFFFF',
    fontSize: 11,
  },
  smallStreak: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  mockApps: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    alignContent: 'flex-start',
  },
  mockAppItem: {
    width: '44%',
    alignItems: 'center',
    gap: 4,
  },
  mockTile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockTileText: {
    color: '#FFFFFF',
    fontSize: 11,
  },
  mockAppName: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 10,
  },
  widgetMedium: {
    height: 140,
    borderRadius: 24,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  mediumLeft: {
    width: 126,
    height: '100%',
    backgroundColor: '#1C1C1E',
  },
  mediumRight: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  mediumSpaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 999,
  },
  mediumSpaceName: {
    color: '#FFFFFF',
    fontSize: 11,
    flex: 1,
  },
  mediumCaption: {
    color: '#FFFFFF',
    fontSize: 12.5,
    lineHeight: 17,
  },
  mediumFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingTop: 7,
    gap: 8,
  },
  mediumFooterTitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    flex: 1,
  },
  mediumFooterVal: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  widgetLabel: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.92)',
    fontSize: 11,
    marginTop: 6,
  },
});
