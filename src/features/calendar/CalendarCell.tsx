import React, { memo, useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppTheme } from '@/theme/useAppTheme';
import { getPhotoContentPosition } from '@/utils/face.utils';
import type { CalendarFrameStyle, PapPhoto } from '@/types/domain.types';

interface CalendarCellProps {
  dayNumber: number | null;
  dateKey: string | null;
  photos: PapPhoto[];
  frameStyle: CalendarFrameStyle;
  isToday: boolean;
  justAdded: boolean;
  showSpaceBorder?: boolean;
  spaceBorderColor?: string | null;
  onPressDay: (dateKey: string, hasPhotos: boolean, isToday: boolean) => void;
}

export const CalendarCell = memo(function CalendarCell({
  dayNumber,
  dateKey,
  photos,
  frameStyle,
  isToday,
  justAdded,
  showSpaceBorder = false,
  spaceBorderColor = null,
  onPressDay,
}: CalendarCellProps) {
  const { colors, spaceTheme, darkMode, radius, fonts } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (justAdded && !reduceMotion) {
      scale.value = withSequence(
        withTiming(0.65, { duration: 60 }),
        withSpring(1.08, { damping: 10, stiffness: 220 }),
        withSpring(1, { damping: 14, stiffness: 180 })
      );
    }
  }, [justAdded, reduceMotion, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!dayNumber || !dateKey) {
    return <View style={styles.emptySlot} />;
  }

  const hasPhotos = photos.length > 0;
  const cover = hasPhotos ? photos[photos.length - 1]! : null;
  const coverUri = cover ? resolvePhotoUri(cover.localPath) : '';
  const hasPendingSync = photos.some((p) => p.syncStatus === 'pending_sync');
  const specialPhoto = photos.find((p) => p.special);
  const isSpecial = Boolean(specialPhoto);
  const stickerChar = specialPhoto?.sticker || '✨';

  const cellRadius =
    frameStyle === 'polaroid'
      ? radius.polaroid
      : frameStyle === 'film'
        ? radius.film
        : radius.cell;

  const frameStyleObj =
    hasPhotos && frameStyle === 'polaroid'
      ? styles.polaroidPadding
      : hasPhotos && frameStyle === 'film'
        ? styles.filmPadding
        : null;

  const frameBg = !hasPhotos
    ? isToday
      ? spaceTheme.tint
      : colors.emptyCellBg
    : frameStyle === 'polaroid'
      ? '#FFFFFF'
      : '#141416';

  return (
    <Animated.View style={[styles.cellWrapper, animStyle]}>
      <Pressable
        onPress={() => onPressDay(dateKey, hasPhotos, isToday)}
        accessibilityRole="button"
        accessibilityLabel={
          hasPhotos
            ? `Foto tanggal ${dayNumber}, ${photos.length} PAP`
            : `Tanggal ${dayNumber}, belum ada PAP`
        }
        style={({ pressed }) => [
          styles.cellBase,
          frameStyleObj,
          {
            backgroundColor: frameBg,
            borderRadius: cellRadius,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
          isToday &&
            !hasPhotos && {
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: spaceTheme.accent,
            },
          isSpecial &&
            !(showSpaceBorder && spaceBorderColor) && {
              borderWidth: 2,
              borderColor: colors.specialGold,
            },
          showSpaceBorder &&
            hasPhotos &&
            spaceBorderColor && {
              borderWidth: 2.5,
              borderColor: spaceBorderColor,
            },
        ]}
      >
        {cover ? (
          <View style={[styles.photoInner, { borderRadius: Math.max(2, cellRadius - 2) }]}>
            {coverUri ? (
              <Image
                key={`${cover.id}-v${cover.localMediaVersion ?? 0}`}
                source={{ uri: coverUri }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                contentPosition={getPhotoContentPosition(cover.focalX, cover.focalY)}
                cachePolicy="memory-disk"
                transition={180}
              />
            ) : (
              <View style={styles.downloadingCenter}>
                <ActivityIndicator size="small" color="#FFFFFF" />
              </View>
            )}
            <LinearGradient
              colors={['rgba(0,0,0,0.38)', 'transparent', 'rgba(0,0,0,0.45)']}
              locations={[0, 0.45, 1]}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <Text style={[styles.dayNumOnPhoto, { fontFamily: fonts.bold }]}>
              {dayNumber}
            </Text>
            {hasPendingSync ? (
              <View style={styles.pendingSyncDot} pointerEvents="none" />
            ) : null}
            {photos.length > 1 ? (
              <View style={styles.stackBadge}>
                <Text style={[styles.stackBadgeText, { fontFamily: fonts.bold }]}>
                  +{photos.length - 1}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <Text
            style={[
              styles.dayNumEmpty,
              {
                color: isToday
                  ? darkMode
                    ? spaceTheme.accent
                    : spaceTheme.tintInk
                  : colors.secondary,
                fontFamily: fonts.semiBold,
              },
            ]}
          >
            {dayNumber}
          </Text>
        )}
      </Pressable>

      {isSpecial ? (
        <View
          pointerEvents="none"
          style={[
            styles.specialSticker,
            {
              backgroundColor: colors.specialBadgeBg,
              borderColor: darkMode ? '#1C1C1E' : '#FFFFFF',
            },
          ]}
        >
          <Text style={styles.stickerText}>{stickerChar}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  emptySlot: {
    width: '13.2%',
    aspectRatio: 3 / 4,
  },
  cellWrapper: {
    width: '13.2%',
    aspectRatio: 3 / 4,
    position: 'relative',
  },
  cellBase: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  polaroidPadding: {
    paddingTop: 2,
    paddingHorizontal: 2,
    paddingBottom: 6,
  },
  filmPadding: {
    paddingVertical: 3,
    paddingHorizontal: 1.5,
  },
  photoInner: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  downloadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1C1C1E',
  },
  dayNumEmpty: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  dayNumOnPhoto: {
    position: 'absolute',
    top: 4,
    left: 5,
    fontSize: 10.5,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  stackBadge: {
    position: 'absolute',
    right: 3,
    bottom: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 20, 22, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  stackBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontVariant: ['tabular-nums'],
  },
  pendingSyncDot: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: '#F59E0B',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  specialSticker: {
    position: 'absolute',
    top: -5,
    right: -4,
    width: 19,
    height: 19,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerText: {
    fontSize: 10,
    lineHeight: 12,
  },
});
