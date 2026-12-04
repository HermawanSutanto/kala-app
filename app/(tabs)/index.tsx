import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronLeft, ChevronRight, Ghost, Play, X } from 'lucide-react-native';

import { KuyangSvg } from '@/components/feedback/KuyangSvg';
import { StreakFlame } from '@/components/feedback/StreakFlame';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { CalendarCell } from '@/features/calendar/CalendarCell';
import { CalendarCharacterModal } from '@/features/calendar/CalendarCharacterModal';
import {
  CalendarCharacterIdle,
  CalendarCharacterOverlay,
} from '@/features/calendar/CalendarCharacterOverlay';
import { StreakDetailModal } from '@/features/calendar/StreakDetailModal';
import { useScrollMinimizeTabBar } from '@/hooks/useScrollMinimizeTabBar';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import {
  WEEKDAYS_ID,
  buildMonthGrid,
  formatMonthYearLabel,
  getMonthPrefix,
  getTodayDateKey,
} from '@/utils/date.utils';
import { getStreakTierInfo } from '@/utils/streak.utils';
import type { PapPhoto } from '@/types/domain.types';

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const { handleScroll } = useScrollMinimizeTabBar();
  const { colors, spaceTheme, fonts } = useAppTheme();

  const spaces = useAppStore((s) => s.spaces);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const viewAllSpaces = useAppStore((s) => s.viewAllSpaces);
  const photosBySpace = useAppStore((s) => s.photosBySpace);
  const switchSpace = useAppStore((s) => s.switchSpace);
  const onThisDay = useAppStore((s) => s.onThisDayBySpace[s.activeSpaceId] ?? null);
  const dismissedOnThisDay = useAppStore((s) => s.dismissedOnThisDay);
  const calYear = useAppStore((s) => s.calYear);
  const calMonth = useAppStore((s) => s.calMonth);
  const lastAddedDateKey = useAppStore((s) => s.lastAddedDateKey);

  const shiftCalendarMonth = useAppStore((s) => s.shiftCalendarMonth);
  const jumpToTodayMonth = useAppStore((s) => s.jumpToTodayMonth);
  const setYearHeatmapOpen = useAppStore((s) => s.setYearHeatmapOpen);
  const setStoryOpen = useAppStore((s) => s.setStoryOpen);
  const dismissOnThisDay = useAppStore((s) => s.dismissOnThisDay);
  const setSpaceSwitcherOpen = useAppStore((s) => s.setSpaceSwitcherOpen);
  const setOnThisDayOpen = useAppStore((s) => s.setOnThisDayOpen);
  const openComposer = useAppStore((s) => s.openComposer);
  const openPhotoStack = useAppStore((s) => s.openPhotoStack);
  const authUser = useAppStore((s) => s.authUser);
  const triggerCloudSync = useAppStore((s) => s.triggerCloudSync);
  const calendarCharacter = useAppStore((s) => s.calendarCharacter);
  const showToast = useAppStore((s) => s.showToast);
  const triggerConfetti = useAppStore((s) => s.triggerConfetti);
  const reduceMotion = useReducedMotion();
  const [refreshing, setRefreshing] = useState(false);
  const [streakModalOpen, setStreakModalOpen] = useState(false);
  const [charModalOpen, setCharModalOpen] = useState(false);
  const [charPlaying, setCharPlaying] = useState(false);

  const currentStreakDays = activeSpace?.streakDays ?? 0;
  const streakScale = useSharedValue(1);
  const prevStreakRef = useRef(currentStreakDays);

  useEffect(() => {
    if (currentStreakDays > prevStreakRef.current && !reduceMotion) {
      streakScale.set(
        withSequence(
          withSpring(1.16, { damping: 9, stiffness: 260 }),
          withSpring(1, { damping: 14, stiffness: 180 })
        )
      );
    }
    prevStreakRef.current = currentStreakDays;
  }, [currentStreakDays, reduceMotion, streakScale]);

  const streakAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: streakScale.value }],
  }));

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      if (authUser) {
        await triggerCloudSync();
      } else {
        showToast('Masuk dengan Google di tab Ruang untuk sinkronisasi cloud');
      }
    } finally {
      setRefreshing(false);
    }
  };

  const spaceColorById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const sp of spaces) {
      map[sp.id] = getSpaceThemePreset(sp.themeId).accent;
    }
    return map;
  }, [spaces]);

  const photos = useMemo(() => {
    if (!viewAllSpaces) {
      return photosBySpace[activeSpace?.id ?? ''] ?? [];
    }
    return spaces.flatMap((sp) => photosBySpace[sp.id] ?? []);
  }, [viewAllSpaces, spaces, photosBySpace, activeSpace?.id]);

  const todayDate = new Date();
  const todayKey = getTodayDateKey(todayDate);
  const isViewingCurrentMonth =
    calYear === todayDate.getFullYear() && calMonth === todayDate.getMonth() + 1;
  const monthPrefix = getMonthPrefix(calYear, calMonth);
  const gridSlots = useMemo(() => buildMonthGrid(calYear, calMonth), [calYear, calMonth]);

  const photosByDate = useMemo(() => {
    const map = new Map<string, PapPhoto[]>();
    for (const p of photos) {
      if (!p.dateKey.startsWith(monthPrefix)) continue;
      const arr = map.get(p.dateKey) ?? [];
      arr.push(p);
      map.set(p.dateKey, arr);
    }
    return map;
  }, [photos, monthPrefix]);

  const totalInMonth = useMemo(() => {
    let count = 0;
    photosByDate.forEach((arr) => {
      count += arr.length;
    });
    return count;
  }, [photosByDate]);

  if (!activeSpace) return null;

  const streakTier = getStreakTierInfo(activeSpace.streakDays);

  const handlePressDay = (dateKey: string, hasPhotos: boolean, isToday: boolean) => {
    if (hasPhotos) {
      openPhotoStack(dateKey, 0);
    } else if (isToday) {
      openComposer();
    } else if (dateKey < todayKey) {
      openComposer('', dateKey);
    } else {
      showToast('Belum bisa mengisi PAP untuk tanggal mendatang');
    }
  };

  return (
    <>
    <ScrollView
      onScroll={handleScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={spaceTheme.accent}
          colors={[spaceTheme.accent]}
        />
      }
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + 8,
          paddingBottom: 112 + insets.bottom,
        },
      ]}
    >
      {/* Floating Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => setSpaceSwitcherOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Ganti Space"
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.97 : 1 }], maxWidth: '55%' }]}
        >
          <GlassSurface variant="pill" style={styles.spacePill}>
            {viewAllSpaces ? (
              <View style={styles.multiDots}>
                {spaces.slice(0, 3).map((sp) => (
                  <View
                    key={sp.id}
                    style={[
                      styles.multiDotItem,
                      { backgroundColor: spaceColorById[sp.id] ?? spaceTheme.accent },
                    ]}
                  />
                ))}
              </View>
            ) : (
              <View style={[styles.spaceDot, { backgroundColor: spaceTheme.accent }]} />
            )}
            <Text
              numberOfLines={1}
              style={[styles.spaceName, { color: colors.ink, fontFamily: fonts.bold }]}
            >
              {viewAllSpaces ? 'Semua Ruang' : activeSpace.name}
            </Text>
            <Text style={[styles.spaceCap, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
              {viewAllSpaces
                ? `${spaces.length} ruang`
                : `${activeSpace.members.length}/${activeSpace.memberCap}`}
            </Text>
            <ChevronDown size={14} color={colors.secondary} />
          </GlassSurface>
        </Pressable>

        <View style={styles.topBarRight}>
          <Pressable
            onPress={() => setCharModalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Pilih karakter kalender"
            style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.94 : 1 }] }]}
          >
            <GlassSurface variant="pill" style={styles.charPill}>
              {calendarCharacter === 'ghost' ? (
                <Text style={styles.charEmoji}>👻</Text>
              ) : calendarCharacter === 'kuyang' ? (
                <KuyangSvg size={15} showGlow={false} />
              ) : calendarCharacter === 'santa' ? (
                <Text style={styles.charEmoji}>🎅</Text>
              ) : calendarCharacter === 'astronaut' ? (
                <Text style={styles.charEmoji}>👨‍🚀</Text>
              ) : calendarCharacter === 'cat' ? (
                <Text style={styles.charEmoji}>🐱</Text>
              ) : calendarCharacter === 'frog' ? (
                <Text style={styles.charEmoji}>🐸</Text>
              ) : calendarCharacter === 'snowman' ? (
                <Text style={styles.charEmoji}>⛄</Text>
              ) : (
                <Ghost size={15} color={colors.secondary} />
              )}
            </GlassSurface>
          </Pressable>

          <Pressable
            onPress={() => {
              triggerConfetti();
              setStreakModalOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Info streak harian"
            style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.95 : 1 }] }]}
          >
            <Animated.View style={streakAnimStyle}>
              <GlassSurface variant="pill" style={styles.streakPill}>
                <StreakFlame streakDays={activeSpace.streakDays} size="sm" />
                <Text
                  style={[
                    styles.streakText,
                    {
                      color: activeSpace.streakDays > 0 ? streakTier.textColor : spaceTheme.accent,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {activeSpace.streakDays} hr
                </Text>
              </GlassSurface>
            </Animated.View>
          </Pressable>
        </View>
      </View>

      {/* Legenda warna Space saat mode Semua Ruang aktif */}
      {viewAllSpaces && spaces.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.spaceLegendRow}
        >
          {spaces.map((sp) => {
            const accent = spaceColorById[sp.id] ?? spaceTheme.accent;
            return (
              <Pressable
                key={sp.id}
                onPress={() => switchSpace(sp.id)}
                accessibilityRole="button"
                style={[
                  styles.spaceLegendChip,
                  {
                    backgroundColor: colors.glassSurface,
                    borderColor: accent,
                  },
                ]}
              >
                <View style={[styles.spaceDot, { backgroundColor: accent }]} />
                <Text
                  numberOfLines={1}
                  style={[styles.spaceLegendText, { color: colors.ink, fontFamily: fonts.semiBold }]}
                >
                  {sp.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Prompt Harian Circle */}
      {!viewAllSpaces && activeSpace.type === 'circle' && activeSpace.dailyPrompt ? (
        <GlassSurface
          variant="card"
          tintColor={spaceTheme.tint}
          style={styles.promptBanner}
        >
          <View style={styles.promptBody}>
            <Text style={[styles.bannerKicker, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
              Prompt Harian Circle
            </Text>
            <Text
              numberOfLines={2}
              style={[styles.promptTitle, { color: spaceTheme.tintInk, fontFamily: fonts.semiBold }]}
            >
              {activeSpace.dailyPrompt}
            </Text>
          </View>
          <Pressable
            onPress={() => openComposer(activeSpace.dailyPrompt ?? '')}
            style={[styles.promptCta, { backgroundColor: spaceTheme.accent }]}
          >
            <Text style={[styles.promptCtaText, { fontFamily: fonts.bold }]}>Jawab PAP</Text>
          </Pressable>
        </GlassSurface>
      ) : null}

      {/* On This Day Banner */}
      {onThisDay && !dismissedOnThisDay ? (
        <Pressable onPress={() => setOnThisDayOpen(true)} style={styles.otdPress}>
          <GlassSurface variant="card" style={styles.otdCard}>
            <Image
              source={{ uri: resolvePhotoUri(onThisDay.localPath) }}
              style={styles.otdThumb}
              contentFit="cover"
            />
            <View style={styles.otdBody}>
              <Text style={[styles.bannerKicker, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
                On This Day · {onThisDay.dateLabel}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.otdTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}
              >
                {onThisDay.title}
              </Text>
              <Text style={[styles.otdSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                {onThisDay.yearsAgo} tahun lalu di Space ini
              </Text>
            </View>
            <ChevronRight size={16} color={colors.tertiary} />
            <Pressable
              onPress={dismissOnThisDay}
              hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Tutup kenangan On This Day"
              style={styles.otdCloseBtn}
            >
              <X size={14} color={colors.tertiary} />
            </Pressable>
          </GlassSurface>
        </Pressable>
      ) : null}

      {/* Visual Calendar Card */}
      <View style={styles.calCardAnchor}>
        <GlassSurface variant="card" style={styles.calCard}>
        <View style={styles.calHeader}>
          <Pressable
            onPress={() => setYearHeatmapOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Buka kalender tahunan"
            style={styles.calTitleBlock}
          >
            <View style={styles.calMonthRow}>
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[styles.calMonth, { color: colors.ink, fontFamily: fonts.bold }]}
              >
                {formatMonthYearLabel(calYear, calMonth)}
              </Text>
              <ChevronDown size={14} color={spaceTheme.accent} />
            </View>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[styles.calSub, { color: colors.secondary, fontFamily: fonts.medium }]}
            >
              {totalInMonth} PAP · Ketuk bulan untuk peta tahun
            </Text>
          </Pressable>
          <View style={styles.calNav}>
            {photos.length > 0 ? (
              <Pressable
                onPress={() => setStoryOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Putar kenangan bulan ini"
                style={[styles.storyPillBtn, { backgroundColor: spaceTheme.tint }]}
              >
                <Play size={11} color={spaceTheme.accent} fill={spaceTheme.accent} />
                <Text style={[styles.todayPillText, { color: spaceTheme.tintInk, fontFamily: fonts.bold }]}>
                  Putar
                </Text>
              </Pressable>
            ) : null}
            {!isViewingCurrentMonth ? (
              <Pressable
                onPress={jumpToTodayMonth}
                accessibilityRole="button"
                accessibilityLabel="Kembali ke bulan ini"
                style={[styles.todayPillBtn, { backgroundColor: spaceTheme.tint }]}
              >
                <Text style={[styles.todayPillText, { color: spaceTheme.tintInk, fontFamily: fonts.bold }]}>
                  Hari Ini
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => shiftCalendarMonth(-1)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
              accessibilityLabel="Bulan sebelumnya"
            >
              <GlassSurface variant="pill" style={styles.calNavBtn}>
                <ChevronLeft size={16} color={colors.ink} />
              </GlassSurface>
            </Pressable>
            <Pressable
              onPress={() => shiftCalendarMonth(1)}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
              accessibilityLabel="Bulan berikutnya"
            >
              <GlassSurface variant="pill" style={styles.calNavBtn}>
                <ChevronRight size={16} color={colors.ink} />
              </GlassSurface>
            </Pressable>
          </View>
        </View>

        <View style={styles.weekdaysRow}>
          {WEEKDAYS_ID.map((w) => (
            <Text
              key={w}
              style={[styles.weekdayText, { color: colors.tertiary, fontFamily: fonts.semiBold }]}
            >
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {gridSlots.map((slot) => {
            const cellPhotos = slot.dateKey ? photosByDate.get(slot.dateKey) ?? [] : [];
            const cover = cellPhotos.length > 0 ? cellPhotos[cellPhotos.length - 1]! : null;
            const borderCol = cover ? (spaceColorById[cover.spaceId] ?? null) : null;
            return (
              <CalendarCell
                key={slot.key}
                dayNumber={slot.dayNumber}
                dateKey={slot.dateKey}
                photos={cellPhotos}
                frameStyle={activeSpace.frameStyle}
                isToday={slot.dateKey === todayKey}
                justAdded={Boolean(slot.dateKey && slot.dateKey === lastAddedDateKey)}
                showSpaceBorder={viewAllSpaces}
                spaceBorderColor={borderCol}
                onPressDay={handlePressDay}
              />
            );
          })}
        </View>

        <View style={[styles.legend, { borderTopColor: colors.separator }]}>
          <View style={styles.legendLeft}>
            <View
              style={[
                styles.legendRing,
                { borderColor: colors.specialGold, backgroundColor: colors.specialBadgeBg },
              ]}
            />
            <Text style={[styles.legendText, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Momen spesial
            </Text>
          </View>
          <Text style={[styles.legendText, { color: colors.secondary, fontFamily: fonts.medium }]}>
            {viewAllSpaces
              ? 'Warna border = asal ruang'
              : activeSpace.type === 'circle'
                ? 'Badge +N = tumpukan foto'
                : 'Kotak putus = PAP hari ini'}
          </Text>
        </View>
        </GlassSurface>
        <CalendarCharacterIdle
          character={calendarCharacter}
          visible={!charPlaying}
          onPress={() => setCharPlaying(true)}
        />
      </View>
    </ScrollView>
    <StreakDetailModal
      visible={streakModalOpen}
      onClose={() => setStreakModalOpen(false)}
      space={activeSpace}
      photos={photosBySpace[activeSpace.id] ?? []}
    />
    <CalendarCharacterModal
      visible={charModalOpen}
      onClose={() => setCharModalOpen(false)}
    />
    <CalendarCharacterOverlay
      character={calendarCharacter}
      playing={charPlaying}
      onFinish={() => setCharPlaying(false)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 15,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 6,
    marginBottom: 8,
  },
  spacePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  spaceDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  multiDots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  multiDotItem: {
    width: 9,
    height: 9,
    borderRadius: 999,
    marginRight: -3,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  spaceLegendRow: {
    flexDirection: 'row',
    gap: 7,
    paddingBottom: 10,
  },
  spaceLegendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  spaceLegendText: {
    fontSize: 11.5,
    maxWidth: 120,
  },
  spaceName: {
    fontSize: 13.5,
    flexShrink: 1,
  },
  spaceCap: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  charPill: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  charEmoji: {
    fontSize: 16,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  streakText: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  promptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    marginBottom: 12,
  },
  promptBody: {
    flex: 1,
  },
  bannerKicker: {
    fontSize: 11,
    marginBottom: 2,
  },
  promptTitle: {
    fontSize: 13,
  },
  promptCta: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  promptCtaText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  otdPress: {
    marginBottom: 12,
  },
  otdCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 11,
  },
  otdThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  otdBody: {
    flex: 1,
  },
  otdTitle: {
    fontSize: 13,
  },
  otdSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  otdCloseBtn: {
    padding: 4,
  },
  calCardAnchor: {
    position: 'relative',
  },
  calCard: {
    borderRadius: 26,
    paddingHorizontal: 12,
    paddingTop: 15,
    paddingBottom: 14,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  calTitleBlock: {
    flex: 1,
    minWidth: 0,
    paddingRight: 4,
  },
  calMonthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calMonth: {
    fontSize: 17,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  storyPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
  },
  calSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  calNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  todayPillBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  todayPillText: {
    fontSize: 11,
  },
  calNavBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  weekdayText: {
    width: '13.2%',
    textAlign: 'center',
    fontSize: 11,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 5,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 9,
    paddingHorizontal: 4,
    borderTopWidth: 1,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendRing: {
    width: 11,
    height: 11,
    borderRadius: 4,
    borderWidth: 2,
  },
  legendText: {
    fontSize: 11,
  },
});
