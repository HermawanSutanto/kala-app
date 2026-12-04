import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { StreakFlame } from '@/components/feedback/StreakFlame';
import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppTheme } from '@/theme/useAppTheme';
import { computeStreakStatus, getStreakTierInfo } from '@/utils/streak.utils';
import type { PapPhoto, Space } from '@/types/domain.types';

interface StreakDetailModalProps {
  visible: boolean;
  onClose: () => void;
  space: Space;
  photos: PapPhoto[];
}

const TIER_MILESTONES = [
  { min: 1, title: 'Percikan', color: '#F97316' },
  { min: 7, title: 'Membara', color: '#F59E0B' },
  { min: 30, title: 'Api Biru', color: '#06B6D4' },
  { min: 100, title: 'Kosmik', color: '#9333EA' },
];

export function StreakDetailModal({ visible, onClose, space, photos }: StreakDetailModalProps) {
  const { colors, spaceTheme, fonts } = useAppTheme();

  const status = useMemo(
    () => computeStreakStatus(photos.map((p) => p.dateKey)),
    [photos]
  );
  const tier = getStreakTierInfo(space.streakDays);

  const progressRatio = useMemo(() => {
    if (tier.nextThreshold === null) return 1;
    const span = Math.max(1, tier.nextThreshold - tier.minDays);
    return Math.min(1, Math.max(0.06, (space.streakDays - tier.minDays) / span));
  }, [space.streakDays, tier.minDays, tier.nextThreshold]);

  return (
    <GlassModalSheet
      visible={visible}
      onClose={onClose}
      title="Api Streak Harian"
      subtitle={space.name}
    >
      <View style={styles.heroBox}>
        <View
          style={[
            styles.flameStage,
            { backgroundColor: tier.auraColor, borderColor: colors.glassBorder },
          ]}
        >
          <StreakFlame streakDays={space.streakDays} size="lg" />
        </View>
        <Text
          style={[
            styles.countText,
            {
              color: space.streakDays > 0 ? tier.textColor : colors.ink,
              fontFamily: fonts.extraBold,
            },
          ]}
        >
          {space.streakDays} Hari
        </Text>
        <View
          style={[
            styles.tierBadge,
            { backgroundColor: tier.auraColor, borderColor: colors.glassBorder },
          ]}
        >
          <Text
            style={[
              styles.tierBadgeText,
              {
                color: space.streakDays > 0 ? tier.textColor : colors.secondary,
                fontFamily: fonts.bold,
              },
            ]}
          >
            {tier.label}
          </Text>
        </View>
        <Text style={[styles.heroHint, { color: colors.secondary, fontFamily: fonts.medium }]}>
          {tier.nextThreshold !== null
            ? `${Math.max(0, tier.nextThreshold - space.streakDays)} hari lagi menuju ${tier.nextLabel}`
            : 'Api streak tertinggi sudah tercapai!'}
        </Text>
      </View>

      <GlassSurface variant="card" style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <Text style={[styles.progressLabel, { color: colors.ink, fontFamily: fonts.semiBold }]}>
            Progres Level Api
          </Text>
          <Text style={[styles.progressMeta, { color: colors.secondary, fontFamily: fonts.bold }]}>
            {tier.nextThreshold !== null
              ? `${space.streakDays}/${tier.nextThreshold} hr`
              : `${space.streakDays} hr · MAX`}
          </Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: colors.inputBg }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(progressRatio * 100)}%`,
                backgroundColor: space.streakDays > 0 ? tier.outerColor : spaceTheme.accent,
              },
            ]}
          />
        </View>

        <View style={styles.tiersRow}>
          {TIER_MILESTONES.map((m) => {
            const unlocked = space.streakDays >= m.min;
            return (
              <View
                key={m.min}
                style={[
                  styles.tierChip,
                  {
                    backgroundColor: unlocked ? `${m.color}22` : colors.inputBg,
                    borderColor: unlocked ? m.color : colors.glassBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tierChipDays,
                    { color: unlocked ? m.color : colors.tertiary, fontFamily: fonts.bold },
                  ]}
                >
                  {m.min}+
                </Text>
                <Text
                  style={[
                    styles.tierChipTitle,
                    { color: unlocked ? colors.ink : colors.tertiary, fontFamily: fonts.medium },
                  ]}
                >
                  {m.title}
                </Text>
              </View>
            );
          })}
        </View>
      </GlassSurface>

      <GlassSurface variant="card" style={styles.shieldCard}>
        <Text style={[styles.shieldTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
          Pelindung Streak (1x/Bulan)
        </Text>
        <Text style={[styles.shieldSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
          {status.freezeUsedThisMonth
            ? 'Terpakai bulan ini untuk menjaga streak tetap menyala saat terlewat 1 hari.'
            : 'Siap melindungi secara otomatis jika kamu terlewat mengirim PAP 1 hari di bulan ini.'}
          {status.inGraceWindow ? ' · Masa tenggang tengah malam (s.d. 02:00) aktif sekarang.' : ''}
        </Text>
      </GlassSurface>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  heroBox: {
    alignItems: 'center',
    marginBottom: 14,
  },
  flameStage: {
    width: 118,
    height: 118,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  countText: {
    fontSize: 28,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  tierBadge: {
    marginTop: 5,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  tierBadgeText: {
    fontSize: 12,
  },
  heroHint: {
    fontSize: 12.5,
    marginTop: 7,
    textAlign: 'center',
  },
  progressCard: {
    padding: 13,
    marginBottom: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 12.5,
  },
  progressMeta: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  tiersRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tierChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 7,
    alignItems: 'center',
  },
  tierChipDays: {
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  tierChipTitle: {
    fontSize: 10,
    marginTop: 1,
  },
  shieldCard: {
    padding: 13,
  },
  shieldTitle: {
    fontSize: 12.5,
    marginBottom: 3,
  },
  shieldSub: {
    fontSize: 11.5,
    lineHeight: 16.5,
  },
});
