import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useAppTheme } from '@/theme/useAppTheme';

export function AmbientBackground() {
  const { colors, spaceTheme } = useAppTheme();

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} pointerEvents="none">
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="washA" cx="14%" cy="6%" r="54%" fx="14%" fy="6%">
            <Stop offset="0%" stopColor={spaceTheme.accent} stopOpacity="0.16" />
            <Stop offset="100%" stopColor={spaceTheme.accent} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="washB" cx="90%" cy="88%" r="54%" fx="90%" fy="88%">
            <Stop offset="0%" stopColor={spaceTheme.accent} stopOpacity="0.13" />
            <Stop offset="100%" stopColor={spaceTheme.accent} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#washA)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#washB)" />
      </Svg>
    </View>
  );
}
