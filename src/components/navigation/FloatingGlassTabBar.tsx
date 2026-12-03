import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Camera, LayoutGrid, Sparkles, Users } from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { triggerHaptic } from '@/utils/haptics.utils';
import type { AppTabKey } from '@/types/domain.types';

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
  const activeTab = useAppStore((s) => s.activeTab);
  const tabMinimized = useAppStore((s) => s.tabMinimized);
  const setTabMinimized = useAppStore((s) => s.setTabMinimized);
  const openComposer = useAppStore((s) => s.openComposer);
  const { colors, spaceTheme, darkMode, fonts } = useAppTheme();

  const [expandedInnerWidth, setExpandedInnerWidth] = useState(252);
  const activeIndex = Math.max(
    0,
    TAB_ITEMS.findIndex((t) => t.key === activeTab)
  );

  const lensTranslate = useSharedValue(0);
  const capsuleProgress = useSharedValue(tabMinimized ? 1 : 0);

  const tabSlotWidth = Math.max(40, expandedInnerWidth / TAB_ITEMS.length);

  useEffect(() => {
    lensTranslate.value = withSpring(activeIndex * tabSlotWidth, {
      damping: 20,
      stiffness: 220,
      mass: 0.7,
    });
  }, [activeIndex, tabSlotWidth, lensTranslate]);

  useEffect(() => {
    capsuleProgress.value = withTiming(tabMinimized ? 1 : 0, { duration: 240 });
  }, [tabMinimized, capsuleProgress]);

  const lensStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lensTranslate.value }],
    opacity: capsuleProgress.value > 0.4 ? 0 : 1,
  }));

  const handleCapsuleInnerLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (!tabMinimized && w > 140 && Math.abs(w - expandedInnerWidth) > 2) {
      setExpandedInnerWidth(w);
    }
  };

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
        <GlassSurface
          variant="pill"
          enableBlur
          tintColor={colors.tabCapsuleBg}
          style={[
            styles.capsule,
            tabMinimized ? styles.capsuleMinimized : styles.capsuleExpanded,
          ]}
        >
          <View style={styles.capsuleInner} onLayout={handleCapsuleInnerLayout}>
            {!tabMinimized ? (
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
            ) : null}

            {TAB_ITEMS.map((item) => {
              const isActive = item.key === activeTab;
              if (tabMinimized && !isActive) return null;

              const color = isActive ? spaceTheme.accent : colors.ink;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => {
                    triggerHaptic('selection');
                    if (tabMinimized) {
                      setTabMinimized(false);
                      return;
                    }
                    onNavigateRoute(item.routeName, item.key);
                  }}
                  accessibilityRole="tab"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: isActive }}
                  style={({ pressed }) => [
                    styles.tabButton,
                    tabMinimized && styles.tabButtonMinimized,
                    {
                      opacity: isActive ? 1 : 0.72,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                >
                  {renderIcon(item.key, color)}
                  {!tabMinimized ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.tabLabel,
                        { color, fontFamily: fonts.semiBold },
                      ]}
                    >
                      {item.label}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </GlassSurface>

        {/* Detached Circular Trailing PAP Orb */}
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
    gap: 10,
  },
  capsule: {
    height: 60,
    padding: 4,
  },
  capsuleExpanded: {
    flex: 1,
  },
  capsuleMinimized: {
    width: 60,
  },
  capsuleInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  lens: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 999,
    elevation: 2,
    shadowColor: '#121216',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  tabButton: {
    flex: 1,
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabButtonMinimized: {
    width: 50,
    flex: 0,
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: -0.1,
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
