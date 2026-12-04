import React, { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { getStreakTierInfo } from '@/utils/streak.utils';

interface StreakFlameProps {
  streakDays: number;
  size?: 'sm' | 'lg';
}

function RisingEmber({
  color,
  offsetX,
  sizePx,
  delayMs,
  travelY,
}: {
  color: string;
  offsetX: number;
  sizePx: number;
  delayMs: number;
  travelY: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        delayMs,
        withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }),
          -1,
          false
        )
      )
    );
  }, [delayMs, progress]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.value < 0.2 ? progress.value * 4.5 : Math.max(0, 1 - progress.value),
    transform: [
      { translateX: offsetX + Math.sin(progress.value * Math.PI * 2) * (sizePx * 0.8) },
      { translateY: -progress.value * travelY },
      { scale: 1 - progress.value * 0.4 },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ember,
        {
          width: sizePx,
          height: sizePx,
          borderRadius: sizePx / 2,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

export function StreakFlame({ streakDays, size = 'sm' }: StreakFlameProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduceMotion = useReducedMotion();
  const tier = getStreakTierInfo(streakDays);

  const flicker = useSharedValue(0);
  const auraPulse = useSharedValue(0);

  const active = streakDays > 0 && !reduceMotion;

  useEffect(() => {
    if (!active) {
      flicker.set(0);
      auraPulse.set(0);
      return;
    }
    const speedMs = tier.id === 'cosmic' ? 520 : tier.id === 'plasma' ? 600 : 760;
    flicker.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: speedMs, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: speedMs, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
    auraPulse.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1350, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 1350, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        true
      )
    );
  }, [active, auraPulse, flicker, tier.id]);

  const baseW = size === 'lg' ? 64 : Math.round(16 * tier.pillScale);
  const baseH = size === 'lg' ? 74 : Math.round(19 * tier.pillScale);
  const boxSize = size === 'lg' ? 84 : 24;

  const flameAnimStyle = useAnimatedStyle(() => {
    const f = flicker.value;
    return {
      transform: [
        { scaleX: 1 - f * 0.05 },
        { scaleY: 1 + f * 0.08 },
        { rotate: `${(f - 0.5) * 4}deg` },
      ],
    };
  });

  const auraAnimStyle = useAnimatedStyle(() => {
    const a = auraPulse.value;
    return {
      opacity: streakDays >= 7 ? 0.55 + a * 0.35 : 0.3,
      transform: [{ scale: 0.92 + a * 0.16 }],
    };
  });

  const embers =
    active && tier.sparkCount > 0
      ? [
          { x: -baseW * 0.18, d: 0 },
          { x: baseW * 0.2, d: 520 },
          { x: 0, d: 980 },
        ].slice(0, tier.sparkCount)
      : [];

  return (
    <View style={[styles.container, { width: boxSize, height: boxSize }]}>
      {streakDays >= 7 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.aura,
            {
              width: boxSize * 0.95,
              height: boxSize * 0.95,
              borderRadius: boxSize,
              backgroundColor: tier.auraColor,
            },
            auraAnimStyle,
          ]}
        />
      ) : null}

      <Animated.View style={[styles.svgWrap, flameAnimStyle]}>
        <Svg width={baseW} height={baseH} viewBox="0 0 24 28">
          <Defs>
            <LinearGradient id={`outer-${uid}`} x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0%" stopColor={tier.outerColor} />
              <Stop offset="65%" stopColor={tier.midColor} />
              <Stop offset="100%" stopColor={tier.innerColor} />
            </LinearGradient>
            <LinearGradient id={`inner-${uid}`} x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0%" stopColor={tier.midColor} />
              <Stop offset="100%" stopColor={tier.innerColor} />
            </LinearGradient>
          </Defs>

          {/* Outer Flame */}
          <Path
            d="M12.6 1.2C12.9 4.8 10.7 6.9 9.2 8.7C7.6 10.6 7.5 12.7 8.1 14.3C7.2 13.7 6.5 12.6 6.4 11.1C4.3 13.1 3.3 16.0 3.9 19.1C4.7 23.2 8.1 26.2 12.1 26.2C16.8 26.2 20.4 22.4 20.4 17.5C20.4 13.2 18.0 9.8 15.6 7.3C14.1 5.7 13.0 3.7 12.6 1.2Z"
            fill={`url(#outer-${uid})`}
          />

          {/* Inner Core Flame */}
          <Path
            d="M12.2 11.4C13.6 13.2 15.6 15.3 15.6 18.2C15.6 20.8 13.9 22.8 11.9 22.8C9.9 22.8 8.3 21.0 8.3 18.5C8.3 16.6 9.3 15.0 10.5 13.8C11.2 13.1 11.8 12.3 12.2 11.4Z"
            fill={`url(#inner-${uid})`}
          />
        </Svg>
      </Animated.View>

      {embers.map((e, idx) => (
        <RisingEmber
          key={idx}
          color={tier.innerColor}
          offsetX={e.x}
          sizePx={size === 'lg' ? 5 : 2.5}
          delayMs={e.d}
          travelY={size === 'lg' ? 38 : 11}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  aura: {
    position: 'absolute',
  },
  svgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ember: {
    position: 'absolute',
    top: '32%',
  },
});
