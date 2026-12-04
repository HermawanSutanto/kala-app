import React, { useEffect } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pencil } from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { IosSwitch } from '@/components/ui/IosSwitch';
import { useScrollMinimizeTabBar } from '@/hooks/useScrollMinimizeTabBar';
import { useAppStore } from '@/store/useAppStore';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import {
  computeEffectiveDaysLeft,
  formatIndonesianDate,
  isAnnualRecurringCategory,
} from '@/utils/date.utils';
import type { ImportantDate } from '@/types/domain.types';

function TodayShimmerOverlay() {
  const reduceMotion = useReducedMotion();
  const sweep = useSharedValue(-1);

  useEffect(() => {
    if (reduceMotion) {
      sweep.set(-1);
      return;
    }
    sweep.set(
      withRepeat(
        withTiming(1.6, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        -1,
        false
      )
    );
  }, [reduceMotion, sweep]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sweep.value * 240 }],
  }));

  if (reduceMotion) return null;

  return (
    <Animated.View style={[styles.shimmerBeam, animStyle]} pointerEvents="none">
      <LinearGradient
        colors={['transparent', 'rgba(255, 215, 130, 0.28)', 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

export default function DatesScreen() {
  const insets = useSafeAreaInsets();
  const { handleScroll } = useScrollMinimizeTabBar();
  const { colors, spaceTheme, fonts } = useAppTheme();

  const spaces = useAppStore((s) => s.spaces);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const viewAllSpaces = useAppStore((s) => s.viewAllSpaces);
  const datesBySpace = useAppStore((s) => s.datesBySpace);
  const setAddDateOpen = useAppStore((s) => s.setAddDateOpen);
  const toggleDateReminder = useAppStore((s) => s.toggleDateReminder);
  const deleteImportantDate = useAppStore((s) => s.deleteImportantDate);
  const triggerConfetti = useAppStore((s) => s.triggerConfetti);
  const showToast = useAppStore((s) => s.showToast);

  if (!activeSpace) return null;

  const sortScore = (d: ImportantDate) => {
    const recurring = d.autoBirthday || isAnnualRecurringCategory(d.category);
    const info = computeEffectiveDaysLeft(d.dateIso, recurring);
    return info.isPast ? 100_000 : info.daysLeft;
  };

  const dates = viewAllSpaces
    ? spaces
        .flatMap((sp) => datesBySpace[sp.id] ?? [])
        .sort((a, b) => sortScore(a) - sortScore(b))
    : [...(datesBySpace[activeSpace.id] ?? [])].sort((a, b) => sortScore(a) - sortScore(b));

  const manualDates = dates.filter((d) => !d.autoBirthday);
  const autoBirthdays = dates.filter((d) => d.autoBirthday);

  const renderDateCard = (d: ImportantDate) => {
    const recurring = d.autoBirthday || isAnnualRecurringCategory(d.category);
    const dayInfo = computeEffectiveDaysLeft(d.dateIso, recurring);
    const isFestive = d.category === 'Anniversary' || d.category === 'Ulang Tahun';
    const cardSpace = spaces.find((sp) => sp.id === d.spaceId);
    const cardAccent = cardSpace ? getSpaceThemePreset(cardSpace.themeId).accent : spaceTheme.accent;

    const cdTopLabel = dayInfo.isToday
      ? 'Hari Ini'
      : dayInfo.isPast
        ? 'Lalu'
        : `H-${dayInfo.daysLeft}`;
    const cdBottomLabel = dayInfo.isToday ? '🎉' : dayInfo.isPast ? 'Kenangan' : 'hari';

    return (
      <Pressable
        key={d.id}
        onPress={() => {
          if (isFestive) {
            triggerConfetti();
            showToast(`Menghitung hari menuju ${d.title}`);
          }
        }}
        onLongPress={() => {
          Alert.alert('Hapus Tanggal Penting?', d.title, [
            { text: 'Batal', style: 'cancel' },
            {
              text: 'Hapus',
              style: 'destructive',
              onPress: () => {
                void deleteImportantDate(d.id);
              },
            },
          ]);
        }}
      >
        <GlassSurface
          variant="card"
          style={[
            styles.dateCard,
            viewAllSpaces
              ? { borderColor: cardAccent, borderWidth: 1.5 }
              : isFestive && {
                  borderColor: 'rgba(255, 159, 28, 0.55)',
                },
          ]}
        >
          {dayInfo.isToday ? <TodayShimmerOverlay /> : null}
          <View style={styles.cardLeft}>
            <View
              style={[
                styles.countdownBox,
                {
                  backgroundColor: isFestive ? 'rgba(255, 159, 28, 0.16)' : spaceTheme.tint,
                  borderColor: isFestive
                    ? 'rgba(255, 159, 28, 0.35)'
                    : 'rgba(120, 120, 128, 0.16)',
                },
              ]}
            >
              <Text
                style={[
                  styles.cdNum,
                  { color: isFestive ? '#D97706' : spaceTheme.accent, fontFamily: fonts.extraBold },
                ]}
              >
                {cdTopLabel}
              </Text>
              <Text
                style={[
                  styles.cdUnit,
                  { color: isFestive ? '#D97706' : spaceTheme.tintInk, fontFamily: fonts.semiBold },
                ]}
              >
                {cdBottomLabel}
              </Text>
            </View>

            <View style={styles.texts}>
              <Text
                numberOfLines={1}
                style={[styles.dateTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}
              >
                {d.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.dateMeta, { color: colors.secondary, fontFamily: fonts.medium }]}
              >
                {formatIndonesianDate(d.dateIso)} · {d.category}
                {recurring ? ' · Tahunan' : ''}
                {viewAllSpaces && cardSpace ? ` · ${cardSpace.name}` : ''}
              </Text>
            </View>
          </View>

          <View style={styles.cardRight}>
            {!d.autoBirthday ? (
              <Pressable
                onPress={() => setAddDateOpen(true, d)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel={`Ubah ${d.title}`}
              >
                <Pencil size={14} color={colors.tertiary} />
              </Pressable>
            ) : null}
            <IosSwitch
              value={d.reminderEnabled}
              onValueChange={() => {
                void toggleDateReminder(d.id);
              }}
              accessibilityLabel={`Pengingat ${d.title}`}
            />
          </View>
        </GlassSurface>
      </Pressable>
    );
  };

  return (
    <ScrollView
      onScroll={handleScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 8, paddingBottom: 112 + insets.bottom },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerBlock}>
          <Text style={[styles.h2, { color: colors.ink, fontFamily: fonts.bold }]}>
            Tanggal Penting
          </Text>
          <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Countdown & pengingat lokal di {viewAllSpaces ? 'Semua Ruang' : activeSpace.name}
          </Text>
        </View>
        <Pressable
          onPress={() => setAddDateOpen(true)}
          style={[styles.addBtn, { backgroundColor: spaceTheme.accent }]}
        >
          <Text style={[styles.addBtnText, { fontFamily: fonts.bold }]}>+ Tambah</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHead}>
        <Text style={[styles.h3, { color: colors.ink, fontFamily: fonts.bold }]}>
          Catatan & Jadwal Space
        </Text>
        <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
          Notifikasi lokal H-1
        </Text>
      </View>

      <View style={styles.list}>
        {manualDates.length > 0 ? (
          manualDates.map(renderDateCard)
        ) : (
          <GlassSurface variant="card" style={styles.emptyCard}>
            <Text style={[styles.emptyText, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Belum ada jadwal penting. Tekan + Tambah untuk mencatat momen spesial.
            </Text>
          </GlassSurface>
        )}
      </View>

      {(activeSpace.type === 'circle' || viewAllSpaces) && autoBirthdays.length > 0 ? (
        <>
          <View style={styles.sectionHead}>
            <Text style={[styles.h3, { color: colors.ink, fontFamily: fonts.bold }]}>
              Ulang Tahun Anggota
            </Text>
            <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Sinkron otomatis dengan daftar anggota
            </Text>
          </View>
          <View style={styles.list}>{autoBirthdays.map(renderDateCard)}</View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 15,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingTop: 4,
    gap: 10,
  },
  headerBlock: {
    flex: 1,
  },
  h2: {
    fontSize: 21,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 14,
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 9,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  list: {
    gap: 8,
    marginBottom: 14,
  },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 12,
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  shimmerBeam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 110,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countdownBox: {
    width: 50,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cdNum: {
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  cdUnit: {
    fontSize: 9.5,
  },
  texts: {
    flex: 1,
  },
  dateTitle: {
    fontSize: 14,
  },
  dateMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyCard: {
    padding: 16,
  },
  emptyText: {
    fontSize: 12.5,
    textAlign: 'center',
  },
});
