import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import { useAppTheme } from '@/theme/useAppTheme';

export type GlassVariant = 'pill' | 'card' | 'sheet' | 'orb';

interface GlassSurfaceProps {
  children: React.ReactNode;
  variant?: GlassVariant;
  style?: StyleProp<ViewStyle>;
  enableBlur?: boolean;
  tintColor?: string;
}

export function GlassSurface({
  children,
  variant = 'card',
  style,
  enableBlur = false,
  tintColor,
}: GlassSurfaceProps) {
  const { colors, darkMode, radius } = useAppTheme();

  const defaultBg =
    variant === 'pill'
      ? colors.glassSurface
      : variant === 'sheet'
        ? colors.sheetBg
        : variant === 'orb'
          ? colors.glassSurfaceStrong
          : colors.glassCard;

  const defaultRadius =
    variant === 'pill' || variant === 'orb'
      ? radius.pill
      : variant === 'sheet'
        ? radius.sheet
        : radius.card;

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: tintColor ?? defaultBg,
          borderColor: colors.glassBorder,
          borderRadius: defaultRadius,
          shadowColor: colors.shadowColor,
        },
        variant === 'sheet' || variant === 'pill' ? styles.elevatedShadow : styles.softShadow,
        style,
      ]}
    >
      {enableBlur && Platform.OS !== 'web' ? (
        <BlurView
          intensity={darkMode ? 45 : 55}
          tint={darkMode ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <LinearGradient
        colors={[colors.glassRimTop, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.2 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  elevatedShadow: {
    elevation: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
  },
  softShadow: {
    elevation: 3,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
});
