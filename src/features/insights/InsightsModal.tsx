import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flame, Heart, MapPin, ScanFace, Sparkles } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatMonthYearLabel } from '@/utils/date.utils';
import { computeSpaceInsights } from '@/utils/insights.utils';
import type { PapPhoto } from '@/types/domain.types';

const EMPTY_PHOTOS: PapPhoto[] = [];

export function InsightsModal() {
  const visible = useAppStore((s) => s.insightsOpen);
  const setVisible = useAppStore((s) => s.setInsightsOpen);
  const calYear = useAppStore((s) => s.calYear);
  const calMonth = useAppStore((s) => s.calMonth);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const photos = useAppStore((s) => s.photosBySpace[s.activeSpaceId] ?? EMPTY_PHOTOS);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const summary = useMemo(
    () => computeSpaceInsights(photos, calYear, calMonth),
    [photos, calYear, calMonth]
  );

  if (!activeSpace) return null;

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title="Kilas Balik & Statistik"
      subtitle={`${activeSpace.name} · ${formatMonthYearLabel(calYear, calMonth)}`}
    >
      <View style={styles.statGrid}>
        <GlassSurface variant="card" style={styles.statCard}>
          <Text style={[styles.statNum, { color: spaceTheme.accent, fontFamily: fonts.extraBold }]}>
            {summary.totalPhotos}
          </Text>
          <Text style={[styles.statLabel, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Total PAP
          </Text>
        </GlassSurface>

        <GlassSurface variant="card" style={styles.statCard}>
          <Text style={[styles.statNum, { color: colors.ink, fontFamily: fonts.extraBold }]}>
            {summary.monthPhotosCount}
          </Text>
          <Text style={[styles.statLabel, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Bulan Ini
          </Text>
        </GlassSurface>

        <GlassSurface variant="card" style={styles.statCard}>
          <View style={styles.statIconRow}>
            <Flame size={16} color={spaceTheme.accent} />
            <Text style={[styles.statNum, { color: spaceTheme.accent, fontFamily: fonts.extraBold }]}>
              {summary.longestStreak}
            </Text>
          </View>
          <Text style={[styles.statLabel, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Streak Terbaik (hr)
          </Text>
        </GlassSurface>

        <GlassSurface variant="card" style={styles.statCard}>
          <Text style={[styles.statNumSm, { color: colors.ink, fontFamily: fonts.bold }]}>
            {summary.favoriteWeekday}
          </Text>
          <Text style={[styles.statLabel, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Hari Teraktif
          </Text>
        </GlassSurface>
      </View>

      <GlassSurface variant="card" style={styles.detailCard}>
        <View style={styles.cardHeader}>
          <ScanFace size={15} color={spaceTheme.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
            Sorotan Deteksi Wajah
          </Text>
        </View>
        <Text style={[styles.detailText, { color: colors.secondary, fontFamily: fonts.medium }]}>
          • {summary.facePhotoCount} foto menampilkan wajah ({summary.smileRatePct}% tersenyum)
        </Text>
        <Text style={[styles.detailText, { color: colors.secondary, fontFamily: fonts.medium }]}>
          • {summary.coupleGroupCount} momen berdua atau bersama grup
        </Text>
      </GlassSurface>

      {summary.topReaction ? (
        <GlassSurface variant="card" style={styles.detailCard}>
          <View style={styles.cardHeader}>
            <Heart size={15} color={spaceTheme.accent} />
            <Text style={[styles.cardTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
              Reaksi Paling Sering
            </Text>
          </View>
          <Text style={[styles.detailHighlight, { color: colors.ink, fontFamily: fonts.bold }]}>
            {summary.topReaction.emoji} dipakai {summary.topReaction.count} kali
          </Text>
        </GlassSurface>
      ) : null}

      <GlassSurface variant="card" style={styles.detailCard}>
        <View style={styles.cardHeader}>
          <MapPin size={15} color={spaceTheme.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
            Lokasi Paling Sering Dikunjungi
          </Text>
        </View>
        {summary.topLocations.length === 0 ? (
          <Text style={[styles.detailText, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Belum ada foto dengan penanda lokasi.
          </Text>
        ) : (
          summary.topLocations.map((loc, i) => (
            <View key={loc.name} style={styles.locRow}>
              <Text style={[styles.detailText, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                {i + 1}. {loc.name}
              </Text>
              <Text style={[styles.locCount, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
                {loc.count} PAP
              </Text>
            </View>
          ))
        )}
      </GlassSurface>

      <GlassSurface variant="card" style={styles.detailCard}>
        <View style={styles.cardHeader}>
          <Sparkles size={15} color={spaceTheme.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
            Suasana Hati (Mood Tag)
          </Text>
        </View>
        <View style={styles.moodWrap}>
          {summary.moodBreakdown.map((m) => (
            <View
              key={m.id}
              style={[
                styles.moodPill,
                { backgroundColor: m.count > 0 ? spaceTheme.tint : colors.pillMutedBg },
              ]}
            >
              <Text
                style={[
                  styles.moodText,
                  {
                    color: m.count > 0 ? spaceTheme.tintInk : colors.secondary,
                    fontFamily: fonts.semiBold,
                  },
                ]}
              >
                {m.emoji} {m.label} ({m.count})
              </Text>
            </View>
          ))}
        </View>
      </GlassSurface>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    width: '48.5%',
    padding: 13,
    alignItems: 'center',
  },
  statIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statNum: {
    fontSize: 22,
  },
  statNumSm: {
    fontSize: 17,
    marginVertical: 3,
  },
  statLabel: {
    fontSize: 11.5,
    marginTop: 2,
  },
  detailCard: {
    padding: 13,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 13.5,
  },
  detailText: {
    fontSize: 12.5,
    lineHeight: 19,
  },
  detailHighlight: {
    fontSize: 15,
  },
  locRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  locCount: {
    fontSize: 12,
  },
  moodWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  moodPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  moodText: {
    fontSize: 11.5,
  },
});
