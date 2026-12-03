import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppStore } from '@/store/useAppStore';

interface KalaSplashOverlayProps {
  ready: boolean;
}

export function KalaSplashOverlay({ ready }: KalaSplashOverlayProps) {
  const [done, setDone] = useState(false);
  const storeDarkMode = useAppStore((s) => s.darkMode);
  const systemScheme = useColorScheme();
  const isDark = ready ? storeDarkMode : systemScheme === 'dark';

  const opacity = useSharedValue(1);
  const scale = useSharedValue(0.94);

  useEffect(() => {
    scale.set(
      withTiming(1, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [scale]);

  useEffect(() => {
    if (!ready || done) return;
    const timer = setTimeout(() => {
      opacity.set(
        withTiming(
          0,
          {
            duration: 320,
            easing: Easing.out(Easing.quad),
          },
          (finished) => {
            if (finished) {
              runOnJS(setDone)(true);
            }
          }
        )
      );
    }, 650);
    return () => clearTimeout(timer);
  }, [ready, done, opacity]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (done) return null;

  return (
    <Animated.View
      pointerEvents={ready ? 'none' : 'auto'}
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        { backgroundColor: isDark ? '#141418' : '#FCECE9' },
        containerStyle,
      ]}
    >
      <Animated.View style={[styles.centerBlock, logoStyle]}>
        <View
          style={[
            styles.logoShadowWrap,
            { backgroundColor: isDark ? '#232329' : '#FFFFFF' },
          ]}
        >
          <Image
            source={require('../../../assets/splash-icon.png')}
            style={styles.logo}
            contentFit="contain"
          />
        </View>
        <Text style={[styles.brand, { color: isDark ? '#F5F5F7' : '#2E1E1A' }]}>
          Kala
        </Text>
        <Text style={[styles.tagline, { color: isDark ? '#A1A1AA' : '#8A5248' }]}>
          Kalender Kenangan Privat
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBlock: {
    alignItems: 'center',
  },
  logoShadowWrap: {
    width: 112,
    height: 112,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    elevation: 6,
    shadowColor: '#C85A4B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: 22,
  },
  brand: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    letterSpacing: 0.2,
  },
});
