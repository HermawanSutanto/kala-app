import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, Pause, Play, X } from 'lucide-react-native';

import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { MOOD_TAGS } from '@/utils/constants';
import { formatIndonesianDate, formatMonthYearLabel, getMonthPrefix } from '@/utils/date.utils';
import { getPhotoContentPosition } from '@/utils/face.utils';

export function MemoryStoryModal() {
  const visible = useAppStore((s) => s.storyOpen);
  const activeSpaceId = useAppStore((s) => s.activeSpaceId);
  const calYear = useAppStore((s) => s.calYear);
  const calMonth = useAppStore((s) => s.calMonth);

  if (!visible) return null;

  return <MemoryStoryPlayer key={`${activeSpaceId}-${calYear}-${calMonth}`} />;
}

function MemoryStoryPlayer() {
  const insets = useSafeAreaInsets();
  const setStoryOpen = useAppStore((s) => s.setStoryOpen);
  const calYear = useAppStore((s) => s.calYear);
  const calMonth = useAppStore((s) => s.calMonth);
  const spaces = useAppStore((s) => s.spaces);
  const viewAllSpaces = useAppStore((s) => s.viewAllSpaces);
  const photosBySpace = useAppStore((s) => s.photosBySpace);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const photos = useMemo(
    () =>
      viewAllSpaces
        ? spaces.flatMap((sp) => photosBySpace[sp.id] ?? [])
        : photosBySpace[activeSpace?.id ?? ''] ?? [],
    [viewAllSpaces, spaces, photosBySpace, activeSpace?.id]
  );
  const { spaceTheme, fonts } = useAppTheme();

  const slides = useMemo(() => {
    const prefix = getMonthPrefix(calYear, calMonth);
    const inMonth = photos.filter((p) => p.dateKey.startsWith(prefix));
    const list = inMonth.length > 0 ? inMonth : photos;
    return [...list].sort(
      (a, b) => a.dateKey.localeCompare(b.dateKey) || a.capturedAt.localeCompare(b.capturedAt)
    );
  }, [photos, calYear, calMonth]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIdx = Math.max(0, Math.min(index, Math.max(0, slides.length - 1)));
  const photo = slides[safeIdx] ?? null;

  const progress = useSharedValue(0);
  const kenBurns = useSharedValue(1);

  useEffect(() => {
    if (!photo || paused) return;
    progress.set(0);
    progress.set(withTiming(1, { duration: 4500, easing: Easing.linear }));
    kenBurns.set(1);
    kenBurns.set(withTiming(1.07, { duration: 4500, easing: Easing.out(Easing.quad) }));

    const timer = setTimeout(() => {
      if (safeIdx + 1 >= slides.length) {
        setStoryOpen(false);
      } else {
        setIndex(safeIdx + 1);
      }
    }, 4500);
    return () => clearTimeout(timer);
  }, [photo, paused, safeIdx, slides.length, progress, kenBurns, setStoryOpen]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  const imageAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: kenBurns.value }],
  }));

  const handleClose = () => {
    setStoryOpen(false);
  };

  if (!activeSpace || !photo) {
    return (
      <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={handleClose}>
        <View style={styles.emptyRoot}>
          <Text style={[styles.emptyTitle, { fontFamily: fonts.bold }]}>
            Belum ada foto untuk diputar
          </Text>
          <Pressable onPress={handleClose} style={[styles.closePill, { backgroundColor: spaceTheme.accent }]}>
            <Text style={[styles.closePillText, { fontFamily: fonts.bold }]}>Tutup</Text>
          </Pressable>
        </View>
      </Modal>
    );
  }

  const moodSpec = photo.moodTag
    ? MOOD_TAGS.find((m) => m.id === photo.moodTag) ?? null
    : null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={handleClose}>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, imageAnimStyle]}>
          {resolvePhotoUri(photo.localPath) ? (
            <Image
              key={`${photo.id}-v${photo.localMediaVersion ?? 0}`}
              source={{ uri: resolvePhotoUri(photo.localPath) }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              contentPosition={getPhotoContentPosition(photo.focalX, photo.focalY)}
              cachePolicy="memory-disk"
            />
          ) : null}
        </Animated.View>

        <LinearGradient
          colors={['rgba(0,0,0,0.6)', 'transparent', 'rgba(0,0,0,0.82)']}
          locations={[0, 0.35, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* Tap Left/Right Navigation */}
        <View style={[StyleSheet.absoluteFill, styles.tapZones]}>
          <Pressable
            onPress={() => setIndex((prev) => Math.max(0, prev - 1))}
            onLongPress={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
            style={styles.tapLeft}
          />
          <Pressable
            onPress={() => {
              if (safeIdx + 1 >= slides.length) {
                handleClose();
              } else {
                setIndex(safeIdx + 1);
              }
            }}
            onLongPress={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
            style={styles.tapRight}
          />
        </View>

        {/* Top Progress Bars & Header */}
        <View style={[styles.topOverlay, { paddingTop: Math.max(insets.top, 14) + 6 }]} pointerEvents="box-none">
          <View style={styles.progressRow}>
            {slides.map((s, idx) => (
              <View key={s.id} style={styles.progressTrack}>
                {idx < safeIdx ? (
                  <View style={[styles.progressFill, { width: '100%' }]} />
                ) : idx === safeIdx ? (
                  <Animated.View style={[styles.progressFill, barStyle]} />
                ) : null}
              </View>
            ))}
          </View>

          <View style={styles.headerRow}>
            <View style={styles.headerTexts}>
              <Text numberOfLines={1} style={[styles.headerTitle, { fontFamily: fonts.bold }]}>
                {activeSpace.name} · {formatMonthYearLabel(calYear, calMonth)}
              </Text>
              <Text numberOfLines={1} style={[styles.headerSub, { fontFamily: fonts.medium }]}>
                {formatIndonesianDate(photo.dateKey)} · {photo.senderName} ({safeIdx + 1}/{slides.length})
              </Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable onPress={() => setPaused((p) => !p)} style={styles.iconBtn}>
                {paused ? <Play size={16} color="#FFFFFF" /> : <Pause size={16} color="#FFFFFF" />}
              </Pressable>
              <Pressable onPress={handleClose} style={styles.iconBtn}>
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Bottom Caption & Metadata */}
        <View
          pointerEvents="none"
          style={[styles.bottomOverlay, { paddingBottom: Math.max(insets.bottom, 16) + 14 }]}
        >
          <View style={styles.metaChipsRow}>
            {photo.location ? (
              <View style={styles.metaChip}>
                <MapPin size={11} color="#FFFFFF" />
                <Text style={[styles.metaChipText, { fontFamily: fonts.semiBold }]}>
                  {photo.location.name}
                </Text>
              </View>
            ) : null}
            {moodSpec ? (
              <View style={styles.metaChip}>
                <Text style={[styles.metaChipText, { fontFamily: fonts.semiBold }]}>
                  {moodSpec.emoji} {moodSpec.label}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.captionText, { fontFamily: fonts.bold }]}>
            {photo.caption}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  emptyRoot: {
    flex: 1,
    backgroundColor: 'rgba(14,14,18,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 14,
  },
  closePill: {
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 999,
  },
  closePillText: {
    color: '#FFFFFF',
    fontSize: 13.5,
  },
  tapZones: {
    flexDirection: 'row',
    zIndex: 5,
  },
  tapLeft: {
    flex: 0.35,
  },
  tapRight: {
    flex: 0.65,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    zIndex: 10,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 12,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTexts: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  headerSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11.5,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 0,
    zIndex: 10,
  },
  metaChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  metaChipText: {
    color: '#FFFFFF',
    fontSize: 11,
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22,
  },
});
