import React, { useEffect, useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Camera, LayoutGrid, Sparkles, Users } from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { getTodayDateKey } from '@/utils/date.utils';
import { triggerHaptic } from '@/utils/haptics.utils';
import type { AppTabKey, PapPhoto } from '@/types/domain.types';

const EMPTY_PHOTOS: PapPhoto[] = [];

interface TabItemSpec {
  key: AppTabKey;
  routeName: string;
  label: string;
}

const TAB_ITEMS: TabItemSpec[] = [
  { key: 'calendar', routeName: 'index', label: 'Kalender' },
  { key: 'archive', routeName: 'archive', label: 'Arsip' },
  { key: 'dates', routeName: 'dates', label: 'Tanggal' },
  { key: 'space', routeName: 'space', label: 'Ruang' },
];

interface FloatingGlassTabBarProps {
  onNavigateRoute: (routeName: string, tabKey: AppTabKey) => void;
}

export function FloatingGlassTabBar({ onNavigateRoute }: FloatingGlassTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const activeTab = useAppStore((s) => s.activeTab);
  const tabMinimized = useAppStore((s) => s.tabMinimized);
  const setTabMinimized = useAppStore((s) => s.setTabMinimized);
  const openComposer = useAppStore((s) => s.openComposer);
  const activePhotos = useAppStore((s) => s.photosBySpace[s.activeSpaceId] ?? EMPTY_PHOTOS);
  const reduceMotion = useReducedMotion();
  const { colors, spaceTheme, darkMode, fonts } = useAppTheme();

  const hasTodayPap = activePhotos.some((p) => p.dateKey === getTodayDateKey());
  const orbPulse = useSharedValue(0);

  useEffect(() => {
    if (hasTodayPap || reduceMotion) {
      orbPulse.set(0);
      return;
    }
    orbPulse.set(
      withRepeat(
        withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }),
        -1,
        false
      )
    );
  }, [hasTodayPap, orbPulse, reduceMotion]);

  const orbHaloStyle = useAnimatedStyle(() => ({
    opacity: hasTodayPap ? 0 : (1 - orbPulse.value) * 0.45,
    transform: [{ scale: 1 + orbPulse.value * 0.24 }],
  }));

  const dockWidth = Math.max(240, windowWidth - 36);
  const expandedCapsuleWidth = Math.max(170, dockWidth - 60 - 10);
  const innerWidth = Math.max(160, expandedCapsuleWidth - 10);
  const tabSlotWidth = innerWidth / TAB_ITEMS.length;

  const activeIndex = Math.max(
    0,
    TAB_ITEMS.findIndex((t) => t.key === activeTab)
  );

  const lensTranslate = useSharedValue(activeIndex * tabSlotWidth);
  const prevMinimizedRef = useRef(tabMinimized);

  useEffect(() => {
    const targetX = activeIndex * tabSlotWidth;
    if (prevMinimizedRef.current && !tabMinimized) {
      lensTranslate.set(targetX);
    } else if (!tabMinimized) {
      lensTranslate.set(
        withSpring(targetX, {
          damping: 20,
          stiffness: 220,
          mass: 0.7,
        })
      );
    }
    prevMinimizedRef.current = tabMinimized;
  }, [activeIndex, tabSlotWidth, tabMinimized, lensTranslate]);

  const lensStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lensTranslate.value }],
  }));

  const renderIcon = (key: AppTabKey, color: string) => {
    switch (key) {
      case 'calendar':
        return <Calendar size={19} color={color} strokeWidth={1.9} />;
      case 'archive':
        return <LayoutGrid size={19} color={color} strokeWidth={1.9} />;
      case 'dates':
        return <Sparkles size={19} color={color} strokeWidth={1.9} />;
      case 'space':
        return <Users size={19} color={color} strokeWidth={1.9} />;
    }
  };

  const bottomOffset = Math.max(insets.bottom, 12) + 9;
  const activeItem = TAB_ITEMS[activeIndex] ?? TAB_ITEMS[0]!;

  return (
    <View style={styles.root} pointerEvents="box-none">
      {/* Progressive Bottom Edge Fade Scrim */}
      <LinearGradient
        colors={[colors.fadeStart, colors.fadeMid, colors.fadeEnd]}
        locations={[0, 0.62, 1]}
        style={[styles.fadeScrim, { height: 96 + insets.bottom }]}
        pointerEvents="none"
      />

      <View
        style={[styles.dockRow, { bottom: bottomOffset }]}
        pointerEvents="box-none"
      >
        {tabMinimized ? (
          <GlassSurface
            key="tab-capsule-min"
            variant="pill"
            enableBlur
            tintColor={colors.tabCapsuleBg}
            style={[styles.capsule, styles.capsuleMinimized]}
          >
            <Pressable
              onPress={() => {
                triggerHaptic('selection');
                setTabMinimized(false);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Buka menu ${activeItem.label}`}
              style={({ pressed }) => [
                styles.minimizedBtn,
                { transform: [{ scale: pressed ? 0.94 : 1 }] },
              ]}
            >
              {renderIcon(activeItem.key, spaceTheme.accent)}
            </Pressable>
          </GlassSurface>
        ) : (
          <GlassSurface
            key="tab-capsule-exp"
            variant="pill"
            enableBlur
            tintColor={colors.tabCapsuleBg}
            style={[styles.capsule, { width: expandedCapsuleWidth }]}
          >
            <View style={[styles.capsuleInner, { width: innerWidth }]}>
              <Animated.View
                style={[
                  styles.lens,
                  {
                    width: tabSlotWidth,
                    backgroundColor: colors.tabLensBg,
                  },
                  lensStyle,
                ]}
                pointerEvents="none"
              />

              {TAB_ITEMS.map((item) => {
                const isActive = item.key === activeTab;
                const color = isActive ? spaceTheme.accent : colors.ink;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => {
                      triggerHaptic('selection');
                      onNavigateRoute(item.routeName, item.key);
                    }}
                    accessibilityRole="tab"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: isActive }}
                    style={({ pressed }) => [
                      styles.tabButton,
                      {
                        width: tabSlotWidth,
                        opacity: isActive ? 1 : 0.72,
                        transform: [{ scale: pressed ? 0.94 : 1 }],
                      },
                    ]}
                  >
                    {renderIcon(item.key, color)}
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.tabLabel,
                        { color, fontFamily: fonts.semiBold },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </GlassSurface>
        )}

        {/* Detached Circular Trailing PAP Orb */}
        <View style={styles.orbWrap}>
          {!hasTodayPap && !reduceMotion ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.orbHalo,
                { borderColor: spaceTheme.accent },
                orbHaloStyle,
              ]}
            />
          ) : null}
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              openComposer();
            }}
            accessibilityRole="button"
            accessibilityLabel="Kirim Daily PAP"
            style={({ pressed }) => [
              styles.orbPressable,
              { transform: [{ scale: pressed ? 0.92 : 1 }] },
            ]}
          >
            <GlassSurface
              variant="orb"
              enableBlur
              tintColor={darkMode ? spaceTheme.accent : spaceTheme.tint}
              style={styles.orb}
            >
              <Camera
                size={22}
                color={darkMode ? '#FFFFFF' : spaceTheme.accent}
                strokeWidth={2}
              />
            </GlassSurface>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
  },
  fadeScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  dockRow: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  capsule: {
    height: 60,
    padding: 4,
  },
  capsuleMinimized: {
    width: 60,
  },
  capsuleInner: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  minimizedBtn: {
    width: 50,
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lens: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 999,
  },
  tabButton: {
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: -0.1,
  },
  orbWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbHalo: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 999,
    borderWidth: 2,
  },
  orbPressable: {
    borderRadius: 999,
  },
  orb: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
