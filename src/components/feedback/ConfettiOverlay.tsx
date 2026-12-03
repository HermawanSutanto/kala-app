import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';

interface ParticleSpec {
  id: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  w: number;
  h: number;
  rotEnd: number;
  color: string;
}

function ConfettiPiece({ spec }: { spec: ParticleSpec }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, {
      duration: 1150,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const gravity = 280 * p * p;
    return {
      opacity: p < 0.7 ? 1 : Math.max(0, 1 - (p - 0.7) / 0.3),
      transform: [
        { translateX: spec.startX + spec.dx * p },
        { translateY: spec.startY + spec.dy * p + gravity },
        { rotate: `${spec.rotEnd * p}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: spec.w,
          height: spec.h,
          backgroundColor: spec.color,
        },
        animStyle,
      ]}
    />
  );
}

function pseudoRandom(seed: number): number {
  const raw = Math.sin(seed * 12.9898) * 43758.5453;
  return raw - Math.floor(raw);
}

export function ConfettiOverlay() {
  const confettiNonce = useAppStore((s) => s.confettiNonce);
  const { spaceTheme } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const [clearedNonce, setClearedNonce] = useState(0);

  useEffect(() => {
    if (confettiNonce === 0 || reduceMotion) return;
    const timer = setTimeout(() => setClearedNonce(confettiNonce), 1250);
    return () => clearTimeout(timer);
  }, [confettiNonce, reduceMotion]);

  const particles = useMemo<ParticleSpec[]>(() => {
    if (confettiNonce === 0 || reduceMotion || clearedNonce === confettiNonce) {
      return [];
    }
    const { width, height } = Dimensions.get('window');
    const palette = [
      spaceTheme.accent,
      '#FF9F1C',
      '#FFD166',
      '#FF6B6B',
      '#4ECDC4',
      '#FFFFFF',
    ];

    return Array.from({ length: 32 }, (_, idx) => {
      const r1 = pseudoRandom(confettiNonce * 100 + idx * 3 + 1);
      const r2 = pseudoRandom(confettiNonce * 100 + idx * 3 + 2);
      const r3 = pseudoRandom(confettiNonce * 100 + idx * 3 + 3);
      const angle = -Math.PI / 2 + (r1 - 0.5) * 1.9;
      const dist = 110 + r2 * 190;
      return {
        id: confettiNonce * 100 + idx,
        startX: width * (0.28 + r3 * 0.44),
        startY: height * 0.28,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 40,
        w: 6 + r1 * 5,
        h: 4 + r2 * 4,
        rotEnd: (r3 - 0.5) * 720,
        color: palette[idx % palette.length]!,
      };
    });
  }, [clearedNonce, confettiNonce, reduceMotion, spaceTheme.accent]);

  if (particles.length === 0) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {particles.map((spec) => (
        <ConfettiPiece key={spec.id} spec={spec} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    borderRadius: 2,
  },
});
