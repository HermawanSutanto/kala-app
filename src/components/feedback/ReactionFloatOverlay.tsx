import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import {
  buildReactionFloatSpecs,
  type FloatingReactionSpec,
} from '@/utils/reaction.utils';
import type { ReactionEmoji } from '@/types/domain.types';

function FloatingReactionItem({
  spec,
  stageWidth,
}: {
  spec: FloatingReactionSpec;
  stageWidth: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        spec.delayMs,
        withTiming(1, {
          duration: spec.durationMs,
          easing: Easing.out(Easing.cubic),
        })
      )
    );
  }, [progress, spec.delayMs, spec.durationMs]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity =
      p <= 0 ? 0 : p < 0.18 ? p / 0.18 : p < 0.7 ? 1 : Math.max(0, 1 - (p - 0.7) / 0.3);
    return {
      opacity,
      transform: [
        { translateX: spec.driftX * p },
        { translateY: -spec.riseY * p },
        { scale: (0.7 + 0.45 * Math.sin(p * Math.PI)) * spec.scale },
        { rotate: `${spec.rotateDeg * p}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.emojiWrap,
        { left: Math.max(14, Math.min(stageWidth - 44, stageWidth * spec.startXRatio)) },
        animStyle,
      ]}
    >
      <Text style={styles.emojiText}>{spec.emoji}</Text>
    </Animated.View>
  );
}

interface ReactionFloatOverlayProps {
  emojis: ReactionEmoji[];
  burstNonce: number;
  stageWidth?: number;
}

export function ReactionFloatOverlay({
  emojis,
  burstNonce,
  stageWidth = 300,
}: ReactionFloatOverlayProps) {
  const reduceMotion = useReducedMotion();
  const [clearedNonce, setClearedNonce] = useState(0);

  useEffect(() => {
    if (burstNonce === 0 || reduceMotion || emojis.length === 0) return;
    const timer = setTimeout(() => setClearedNonce(burstNonce), 1750);
    return () => clearTimeout(timer);
  }, [burstNonce, emojis.length, reduceMotion]);

  const specs = useMemo(() => {
    if (burstNonce === 0 || reduceMotion || clearedNonce === burstNonce) {
      return [];
    }
    return buildReactionFloatSpecs(emojis, burstNonce);
  }, [burstNonce, clearedNonce, emojis, reduceMotion]);

  if (specs.length === 0) return null;

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="none">
      {specs.map((spec) => (
        <FloatingReactionItem key={spec.id} spec={spec} stageWidth={stageWidth} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    overflow: 'hidden',
    zIndex: 20,
  },
  emojiWrap: {
    position: 'absolute',
    bottom: 34,
  },
  emojiText: {
    fontSize: 26,
  },
});
