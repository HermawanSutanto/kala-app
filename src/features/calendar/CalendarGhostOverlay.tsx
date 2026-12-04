import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { CuteGhostSvg, type GhostExpressionMode } from '@/components/feedback/CuteGhostSvg';
import { triggerHaptic } from '@/utils/haptics.utils';

interface CalendarGhostIdleProps {
  visible: boolean;
  onPress: () => void;
}

/**
 * Small decorative ghost docked at the bottom-left corner of the Calendar card.
 */
export function CalendarGhostIdle({ visible, onPress }: CalendarGhostIdleProps) {
  const reduceMotion = useReducedMotion();
  const [blinking, setBlinking] = useState(false);

  const opacity = useSharedValue(visible ? 1 : 0);
  const bob = useSharedValue(0);

  useEffect(() => {
    opacity.set(withTiming(visible ? 1 : 0, { duration: 280, easing: Easing.out(Easing.quad) }));
  }, [opacity, visible]);

  useEffect(() => {
    if (reduceMotion || !visible) {
      cancelAnimation(bob);
      bob.set(0);
      return;
    }
    bob.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [bob, reduceMotion, visible]);

  useEffect(() => {
    if (!visible || reduceMotion) return;
    let blinkTimeout: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setBlinking(true);
      blinkTimeout = setTimeout(() => setBlinking(false), 140);
    }, 3800);
    return () => {
      clearInterval(interval);
      if (blinkTimeout) clearTimeout(blinkTimeout);
      setBlinking(false);
    };
  }, [reduceMotion, visible]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: -bob.value * 5 },
      { rotate: `${(bob.value - 0.5) * 6}deg` },
      { scale: 0.96 + opacity.value * 0.04 },
    ],
  }));

  return (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[styles.idleAnchor, containerStyle]}
    >
      <Pressable
        onPress={() => {
          triggerHaptic('light');
          onPress();
        }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Mainkan animasi Hantu Lucu"
        style={({ pressed }) => [
          styles.idlePressable,
          { transform: [{ scale: pressed ? 0.9 : 1 }] },
        ]}
      >
        <CuteGhostSvg size={44} mode="smile" blinking={blinking} showGlow />
      </Pressable>
    </Animated.View>
  );
}

interface CalendarGhostOverlayProps {
  playing: boolean;
  onFinish: () => void;
}

const STAR_SPOTS = [
  { d: 'M 55 92 L 57.5 99.5 L 65 102 L 57.5 104.5 L 55 112 L 52.5 104.5 L 45 102 L 52.5 99.5 Z', fill: '#fde68a' },
  { d: 'M 306 205 L 308 211 L 314 213 L 308 215 L 306 221 L 304 215 L 298 213 L 304 211 Z', fill: '#e0e7ff' },
  { d: 'M 64 395 L 66 400 L 71 402 L 66 404 L 64 409 L 62 404 L 57 402 L 62 400 Z', fill: '#fbcfe8' },
  { d: 'M 282 460 L 284 465 L 289 467 L 284 469 L 282 474 L 280 469 L 275 467 L 280 465 Z', fill: '#bae6fd' },
];

const DUST_SPOTS = [
  { cx: 46, cy: 175, r: 2.3, fill: '#f8fafc' },
  { cx: 316, cy: 128, r: 2.0, fill: '#fde68a' },
  { cx: 74, cy: 255, r: 3.1, fill: '#c4b5fd' },
  { cx: 294, cy: 278, r: 2.6, fill: '#bae6fd' },
  { cx: 52, cy: 520, r: 2.8, fill: '#f5d0fe' },
  { cx: 304, cy: 545, r: 2.4, fill: '#e0e7ff' },
];

/**
 * Full-screen transparent vignette overlay playing the Cute Ghost 4-phase animation
 * with smooth fade-in and fade-out transitions over the Calendar UI.
 */
export function CalendarGhostOverlay({ playing, onFinish }: CalendarGhostOverlayProps) {
  if (!playing) return null;
  return <CalendarGhostOverlayContent onFinish={onFinish} />;
}

function CalendarGhostOverlayContent({ onFinish }: { onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const [expression, setExpression] = useState<GhostExpressionMode>('smile');
  const [blinking, setBlinking] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishingRef = useRef(false);

  const overlayOpacity = useSharedValue(0);
  const posX = useSharedValue(width * 0.18);
  const posY = useSharedValue(height * 0.24);
  const ghostScale = useSharedValue(0.45);
  const ghostOpacity = useSharedValue(0);
  const bobProgress = useSharedValue(0);
  const twinkle = useSharedValue(0);

  const clearAllTimers = useCallback(() => {
    for (const t of timersRef.current) {
      clearTimeout(t);
    }
    timersRef.current = [];
  }, []);

  const finishAndFadeOut = useCallback(
    (durationMs = 450) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      clearAllTimers();
      overlayOpacity.set(
        withTiming(0, { duration: durationMs, easing: Easing.out(Easing.quad) })
      );
      const t = setTimeout(() => {
        onFinish();
      }, durationMs + 30);
      timersRef.current.push(t);
    },
    [clearAllTimers, onFinish, overlayOpacity]
  );

  useEffect(() => {
    finishingRef.current = false;

    overlayOpacity.set(0);
    overlayOpacity.set(
      withTiming(1, { duration: 380, easing: Easing.out(Easing.quad) })
    );

    twinkle.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    if (reduceMotion) {
      posX.set(width * 0.5);
      posY.set(height * 0.46);
      ghostScale.set(0.85);
      ghostOpacity.set(withTiming(1, { duration: 350 }));
      bobProgress.set(0);

      const tExpr = setTimeout(() => setExpression('surprised'), 900);
      const tEnd = setTimeout(() => finishAndFadeOut(380), 2100);
      timersRef.current.push(tExpr, tEnd);
      return () => clearAllTimers();
    }

    // Constant gentle bob & squish loop
    bobProgress.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    // Starting position (Phase 1)
    posX.set(width * 0.18);
    posY.set(height * 0.25);
    ghostScale.set(0.42);
    ghostOpacity.set(0);

    // Opacity timeline: fade in smoothly -> stay vivid -> fade dissolve at Phase 4
    ghostOpacity.set(
      withSequence(
        withTiming(0.92, { duration: 600, easing: Easing.out(Easing.quad) }),
        withTiming(0.98, { duration: 4400 }),
        withTiming(1, { duration: 1750 }),
        withTiming(0, { duration: 650, easing: Easing.out(Easing.quad) })
      )
    );

    // X path: figure-8 roaming -> center lock -> zoom center
    posX.set(
      withSequence(
        withTiming(width * 0.32, { duration: 640, easing: Easing.out(Easing.quad) }),
        withTiming(width * 0.74, { duration: 820, easing: Easing.inOut(Easing.sin) }),
        withTiming(width * 0.27, { duration: 960, easing: Easing.inOut(Easing.sin) }),
        withTiming(width * 0.73, { duration: 940, easing: Easing.inOut(Easing.sin) }),
        withTiming(width * 0.5, { duration: 640, easing: Easing.inOut(Easing.quad) }),
        withTiming(width * 0.5, { duration: 3400 })
      )
    );

    // Y path: figure-8 roaming -> lock target -> dramatic forward drop
    posY.set(
      withSequence(
        withTiming(height * 0.21, { duration: 640, easing: Easing.out(Easing.quad) }),
        withTiming(height * 0.24, { duration: 820, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.41, { duration: 960, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.44, { duration: 940, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.46, { duration: 640, easing: Easing.inOut(Easing.quad) }),
        withTiming(height * 0.44, { duration: 500, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.46, { duration: 500, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.51, { duration: 1800, easing: Easing.inOut(Easing.cubic) }),
        withTiming(height * 0.52, { duration: 650, easing: Easing.out(Easing.quad) })
      )
    );

    // Scale path: cute small roamer -> pause -> dramatic screen zoom -> dissolve
    ghostScale.set(
      withSequence(
        withTiming(0.48, { duration: 640, easing: Easing.out(Easing.quad) }),
        withTiming(0.56, { duration: 820, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.52, { duration: 960, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.60, { duration: 940, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.64, { duration: 640, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.68, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
        withTiming(1.85, { duration: 920, easing: Easing.in(Easing.cubic) }),
        withTiming(4.6, { duration: 880, easing: Easing.inOut(Easing.cubic) }),
        withTiming(5.5, { duration: 650, easing: Easing.out(Easing.quad) })
      )
    );

    // Expression & blink milestones matching the 8s choreography
    const tBlink1 = setTimeout(() => setBlinking(true), 1750);
    const tBlink1End = setTimeout(() => setBlinking(false), 1920);
    const tBlink2 = setTimeout(() => setBlinking(true), 3450);
    const tBlink2End = setTimeout(() => setBlinking(false), 3620);
    const tSurprised = setTimeout(() => setExpression('surprised'), 4250);
    const tFadeOut = setTimeout(() => finishAndFadeOut(460), 7420);

    timersRef.current.push(
      tBlink1,
      tBlink1End,
      tBlink2,
      tBlink2End,
      tSurprised,
      tFadeOut
    );

    return () => {
      clearAllTimers();
      cancelAnimation(overlayOpacity);
      cancelAnimation(posX);
      cancelAnimation(posY);
      cancelAnimation(ghostScale);
      cancelAnimation(ghostOpacity);
      cancelAnimation(bobProgress);
      cancelAnimation(twinkle);
    };
  }, [
    bobProgress,
    clearAllTimers,
    finishAndFadeOut,
    ghostOpacity,
    ghostScale,
    height,
    overlayOpacity,
    posX,
    posY,
    reduceMotion,
    twinkle,
    width,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const sparkleLayerStyle = useAnimatedStyle(() => ({
    opacity: 0.45 + twinkle.value * 0.55,
  }));

  const ghostStageStyle = useAnimatedStyle(() => ({
    opacity: ghostOpacity.value,
    transform: [
      { translateX: posX.value },
      { translateY: posY.value },
      { scale: ghostScale.value },
    ],
  }));

  const ghostBobStyle = useAnimatedStyle(() => {
    const b = bobProgress.value;
    return {
      transform: [
        { translateY: -b * 9 },
        { rotate: `${(b - 0.5) * 6}deg` },
        { scaleX: 1.02 - b * 0.05 },
        { scaleY: 0.98 + b * 0.05 },
      ],
    };
  });

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={() => finishAndFadeOut(320)}
    >
      <Pressable
        onPress={() => finishAndFadeOut(320)}
        accessibilityRole="button"
        accessibilityLabel="Tutup animasi Hantu Lucu"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[StyleSheet.absoluteFill, overlayStyle]} pointerEvents="none">
          {/* Vignette-only transparent night veil so Calendar UI remains visible */}
          <Svg
            width={width}
            height={height}
            viewBox="0 0 360 640"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <RadialGradient id="ghostVignette" cx="50%" cy="46%" r="70%">
                <Stop offset="0%" stopColor="#0f122b" stopOpacity="0.06" />
                <Stop offset="48%" stopColor="#141336" stopOpacity="0.32" />
                <Stop offset="82%" stopColor="#08091a" stopOpacity="0.7" />
                <Stop offset="100%" stopColor="#04050d" stopOpacity="0.86" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="360" height="640" fill="url(#ghostVignette)" />
          </Svg>

          {/* Twinkling stars & drifting dust around edges */}
          <Animated.View style={[StyleSheet.absoluteFill, sparkleLayerStyle]}>
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="xMidYMid slice"
            >
              {STAR_SPOTS.map((s, idx) => (
                <Path key={`star-${idx}`} d={s.d} fill={s.fill} />
              ))}
              {DUST_SPOTS.map((d, idx) => (
                <Circle key={`dust-${idx}`} cx={d.cx} cy={d.cy} r={d.r} fill={d.fill} />
              ))}
            </Svg>
          </Animated.View>

          {/* Animated Flying & Zooming Ghost */}
          <Animated.View style={[styles.ghostBox, ghostStageStyle]}>
            <Animated.View style={ghostBobStyle}>
              <CuteGhostSvg size={116} mode={expression} blinking={blinking} showGlow />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  idleAnchor: {
    position: 'absolute',
    left: -4,
    bottom: -18,
    zIndex: 6,
  },
  idlePressable: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 116,
    height: 116,
    marginLeft: -58,
    marginTop: -58,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
