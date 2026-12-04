import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { KuyangSvg, type KuyangExpressionMode } from '@/components/feedback/KuyangSvg';

interface CalendarKuyangOverlayProps {
  playing: boolean;
  onFinish: () => void;
}

const NIGHT_STARS = [
  { d: 'M 42 74 L 44 80 L 50 82 L 44 84 L 42 90 L 40 84 L 34 82 L 40 80 Z', fill: '#ffe4e6' },
  { d: 'M 314 142 L 316 148 L 322 150 L 316 152 L 314 158 L 312 152 L 306 150 L 312 148 Z', fill: '#fda4af' },
  { d: 'M 54 495 L 56 501 L 62 503 L 56 505 L 54 511 L 52 505 L 46 503 L 52 501 Z', fill: '#ffe4e6' },
  { d: 'M 296 540 L 298 545 L 303 547 L 298 549 L 296 554 L 294 549 L 289 547 L 294 545 Z', fill: '#fecdd3' },
];

const AMBIENT_EMBERS = [
  { cx: 68, cy: 190, r: 2.3, fill: '#fb923c' },
  { cx: 294, cy: 250, r: 2.6, fill: '#fb7185' },
  { cx: 74, cy: 410, r: 2.2, fill: '#fb923c' },
  { cx: 288, cy: 448, r: 2.4, fill: '#f43f5e' },
];

const DISSOLVE_DOTS = [
  { cx: 0, cy: -82, r: 5.2, fill: '#f43f5e', opacity: 0.85 },
  { cx: 58, cy: -58, r: 6.0, fill: '#fb923c', opacity: 0.78 },
  { cx: 82, cy: 0, r: 4.8, fill: '#e11d48', opacity: 0.8 },
  { cx: 58, cy: 58, r: 6.2, fill: '#f43f5e', opacity: 0.75 },
  { cx: 0, cy: 82, r: 5.2, fill: '#fb923c', opacity: 0.82 },
  { cx: -58, cy: 58, r: 6.2, fill: '#f43f5e', opacity: 0.75 },
  { cx: -82, cy: 0, r: 4.8, fill: '#e11d48', opacity: 0.8 },
  { cx: -58, cy: -58, r: 6.0, fill: '#fb923c', opacity: 0.78 },
  { cx: 30, cy: -38, r: 3.4, fill: '#fda4af', opacity: 0.7 },
  { cx: -30, cy: -38, r: 3.4, fill: '#fda4af', opacity: 0.7 },
  { cx: 34, cy: 34, r: 3.8, fill: '#be123c', opacity: 0.68 },
  { cx: -34, cy: 34, r: 3.8, fill: '#be123c', opacity: 0.68 },
];

const KUYANG_BOX_WIDTH = 132;
const KUYANG_BOX_HEIGHT = Math.round(KUYANG_BOX_WIDTH * (288 / 164));

/**
 * Full-screen transparent vignette overlay playing the 4-phase Kuyang animation
 * (roam -> approach -> zoom to screen -> dissolve) over the Calendar UI.
 */
export function CalendarKuyangOverlay({ playing, onFinish }: CalendarKuyangOverlayProps) {
  if (!playing) return null;
  return <CalendarKuyangOverlayContent onFinish={onFinish} />;
}

function CalendarKuyangOverlayContent({ onFinish }: { onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const [mode, setMode] = useState<KuyangExpressionMode>('roam');

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishingRef = useRef(false);

  const overlayOpacity = useSharedValue(0);
  const posX = useSharedValue(width * 0.22);
  const posY = useSharedValue(height * 0.25);
  const kuyangScale = useSharedValue(0.38);
  const kuyangOpacity = useSharedValue(0);
  const bobFloat = useSharedValue(0);
  const tiltDeg = useSharedValue(6);
  const shakeX = useSharedValue(0);
  const shakeY = useSharedValue(0);
  const shakeRot = useSharedValue(0);
  const twinkle = useSharedValue(0);
  const flashOpacity = useSharedValue(0);
  const flashScale = useSharedValue(0.7);
  const burstOpacity = useSharedValue(0);
  const burstScale = useSharedValue(0.45);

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
          withTiming(1, { duration: 1350, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1350, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    if (reduceMotion) {
      posX.set(width * 0.5);
      posY.set(height * 0.48);
      kuyangScale.set(0.85);
      kuyangOpacity.set(withTiming(1, { duration: 350 }));
      tiltDeg.set(0);

      const tZoomExpr = setTimeout(() => setMode('zoom'), 900);
      const tEnd = setTimeout(() => finishAndFadeOut(380), 2200);
      timersRef.current.push(tZoomExpr, tEnd);
      return () => clearAllTimers();
    }

    // Gentle floating motion while roaming
    bobFloat.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    // Phase 1-4 Position (centered cleanly at (0.5w, 0.5h) from 3.8s onward)
    posX.set(width * 0.22);
    posY.set(height * 0.25);

    posX.set(
      withSequence(
        withTiming(width * 0.26, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(width * 0.77, { duration: 950, easing: Easing.inOut(Easing.sin) }),
        withTiming(width * 0.24, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        withTiming(width * 0.5, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
        withTiming(width * 0.5, { duration: 4200 })
      )
    );

    posY.set(
      withSequence(
        withTiming(height * 0.23, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(height * 0.31, { duration: 950, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.62, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.5, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
        withTiming(height * 0.5, { duration: 4200 })
      )
    );

    // Tilt settles to 0deg right as Kuyang locks onto center
    tiltDeg.set(6);
    tiltDeg.set(
      withSequence(
        withTiming(10, { duration: 950, easing: Easing.inOut(Easing.sin) }),
        withTiming(-10, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        withTiming(2, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 500, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 4150 })
      )
    );

    // Scale: small roamer -> approach -> dramatic zoom into eyes -> dissolve expand
    kuyangScale.set(0.36);
    kuyangScale.set(
      withSequence(
        withTiming(0.4, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(0.48, { duration: 950, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.56, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.66, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.76, { duration: 600, easing: Easing.inOut(Easing.quad) }),
        withTiming(1.58, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
        withTiming(3.85, { duration: 800, easing: Easing.in(Easing.cubic) }),
        withTiming(4.65, { duration: 700, easing: Easing.inOut(Easing.cubic) }),
        withTiming(5.5, { duration: 800, easing: Easing.out(Easing.quad) })
      )
    );

    kuyangOpacity.set(0);
    kuyangOpacity.set(
      withSequence(
        withTiming(0.94, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(0.98, { duration: 3350 }),
        withTiming(1, { duration: 3300 }),
        withTiming(0, { duration: 800, easing: Easing.out(Easing.quad) })
      )
    );

    // Phase 3 micro-shake around (0, 0) during peak zoom (5.6s -> 7.1s)
    shakeX.set(
      withDelay(
        5600,
        withSequence(
          withTiming(-2.8, { duration: 140 }),
          withTiming(2.8, { duration: 140 }),
          withTiming(-3.2, { duration: 140 }),
          withTiming(3.2, { duration: 140 }),
          withTiming(-2.2, { duration: 140 }),
          withTiming(1.6, { duration: 140 }),
          withTiming(0, { duration: 140 })
        )
      )
    );
    shakeY.set(
      withDelay(
        5600,
        withSequence(
          withTiming(-1.6, { duration: 140 }),
          withTiming(1.6, { duration: 140 }),
          withTiming(1.4, { duration: 140 }),
          withTiming(-1.4, { duration: 140 }),
          withTiming(-1.5, { duration: 140 }),
          withTiming(1.0, { duration: 140 }),
          withTiming(0, { duration: 140 })
        )
      )
    );
    shakeRot.set(
      withDelay(
        5600,
        withSequence(
          withTiming(-1.5, { duration: 140 }),
          withTiming(1.5, { duration: 140 }),
          withTiming(-1.8, { duration: 140 }),
          withTiming(1.8, { duration: 140 }),
          withTiming(-1.2, { duration: 140 }),
          withTiming(0.8, { duration: 140 }),
          withTiming(0, { duration: 140 })
        )
      )
    );

    // Radial crimson-white flash at zoom peak (~6.2s)
    flashOpacity.set(
      withDelay(
        6200,
        withSequence(
          withTiming(0.58, { duration: 360, easing: Easing.out(Easing.quad) }),
          withTiming(0.16, { duration: 360, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 420, easing: Easing.out(Easing.quad) })
        )
      )
    );
    flashScale.set(
      withDelay(
        6200,
        withSequence(
          withTiming(1.06, { duration: 360, easing: Easing.out(Easing.quad) }),
          withTiming(1.22, { duration: 360, easing: Easing.out(Easing.quad) }),
          withTiming(1.32, { duration: 420, easing: Easing.out(Easing.quad) })
        )
      )
    );

    // Symmetric ember dissolve burst from (0.5w, 0.5h) at ~6.85s
    burstOpacity.set(
      withDelay(
        6850,
        withSequence(
          withTiming(0.92, { duration: 240, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 760, easing: Easing.out(Easing.quad) })
        )
      )
    );
    burstScale.set(
      withDelay(
        6850,
        withSequence(
          withTiming(0.95, { duration: 240, easing: Easing.out(Easing.quad) }),
          withTiming(1.95, { duration: 760, easing: Easing.out(Easing.quad) })
        )
      )
    );

    const tSwitchMode = setTimeout(() => setMode('zoom'), 5300);
    const tFadeOut = setTimeout(() => finishAndFadeOut(460), 7750);
    timersRef.current.push(tSwitchMode, tFadeOut);

    return () => {
      clearAllTimers();
      cancelAnimation(overlayOpacity);
      cancelAnimation(posX);
      cancelAnimation(posY);
      cancelAnimation(kuyangScale);
      cancelAnimation(kuyangOpacity);
      cancelAnimation(bobFloat);
      cancelAnimation(tiltDeg);
      cancelAnimation(shakeX);
      cancelAnimation(shakeY);
      cancelAnimation(shakeRot);
      cancelAnimation(twinkle);
      cancelAnimation(flashOpacity);
      cancelAnimation(flashScale);
      cancelAnimation(burstOpacity);
      cancelAnimation(burstScale);
    };
  }, [
    bobFloat,
    burstOpacity,
    burstScale,
    clearAllTimers,
    finishAndFadeOut,
    flashOpacity,
    flashScale,
    height,
    kuyangOpacity,
    kuyangScale,
    overlayOpacity,
    posX,
    posY,
    reduceMotion,
    shakeRot,
    shakeX,
    shakeY,
    tiltDeg,
    twinkle,
    width,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const ambientStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + twinkle.value * 0.6,
  }));

  const kuyangStageStyle = useAnimatedStyle(() => ({
    opacity: kuyangOpacity.value,
    transform: [
      { translateX: posX.value },
      { translateY: posY.value },
      { scale: kuyangScale.value },
    ],
  }));

  const kuyangBobStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -bobFloat.value * 7 },
      { rotate: `${tiltDeg.value}deg` },
    ],
  }));

  const kuyangShakeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shakeX.value },
      { translateY: shakeY.value },
      { rotate: `${shakeRot.value}deg` },
    ],
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: flashScale.value },
    ],
  }));

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: burstScale.value },
    ],
  }));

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
        accessibilityLabel="Tutup animasi Kuyang"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[StyleSheet.absoluteFill, overlayStyle]} pointerEvents="none">
          {/* Vignette-only transparent crimson night veil so Calendar UI stays visible */}
          <Svg
            width={width}
            height={height}
            viewBox="0 0 360 640"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <RadialGradient id="kuyangVignette" cx="50%" cy="50%" r="72%">
                <Stop offset="0%" stopColor="#0c040e" stopOpacity="0.06" />
                <Stop offset="48%" stopColor="#260d1e" stopOpacity="0.34" />
                <Stop offset="82%" stopColor="#12040e" stopOpacity="0.72" />
                <Stop offset="100%" stopColor="#060208" stopOpacity="0.88" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="360" height="640" fill="url(#kuyangVignette)" />
          </Svg>

          {/* Twinkling Stars & Floating Crimson Embers near edges */}
          <Animated.View style={[StyleSheet.absoluteFill, ambientStyle]}>
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="xMidYMid slice"
            >
              {NIGHT_STARS.map((s, idx) => (
                <Path key={`k-star-${idx}`} d={s.d} fill={s.fill} />
              ))}
              {AMBIENT_EMBERS.map((e, idx) => (
                <Circle key={`k-ember-${idx}`} cx={e.cx} cy={e.cy} r={e.r} fill={e.fill} />
              ))}
            </Svg>
          </Animated.View>

          {/* Flying, Approaching & Zooming Kuyang (centered cleanly on eyes) */}
          <Animated.View style={[styles.kuyangBox, kuyangStageStyle]}>
            <Animated.View style={kuyangBobStyle}>
              <Animated.View style={kuyangShakeStyle}>
                <KuyangSvg size={KUYANG_BOX_WIDTH} mode={mode} showGlow centeredPivot />
              </Animated.View>
            </Animated.View>
          </Animated.View>

          {/* Symmetric Crimson-Ember Dissolve Burst from Screen Center */}
          <Animated.View style={[styles.centerBurstBox, burstStyle]}>
            <Svg width={200} height={200} viewBox="-100 -100 200 200">
              {DISSOLVE_DOTS.map((d, idx) => (
                <Circle
                  key={`burst-${idx}`}
                  cx={d.cx}
                  cy={d.cy}
                  r={d.r}
                  fill={d.fill}
                  opacity={d.opacity}
                />
              ))}
            </Svg>
          </Animated.View>

          {/* Crimson-White Radial Screen Flash at Zoom Peak */}
          <Animated.View style={[styles.flashBox, flashStyle]}>
            <Svg width={420} height={420} viewBox="0 0 420 420">
              <Defs>
                <RadialGradient id="kuyangFlashGrad" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                  <Stop offset="32%" stopColor="#fda4af" stopOpacity="0.72" />
                  <Stop offset="72%" stopColor="#e11d48" stopOpacity="0.28" />
                  <Stop offset="100%" stopColor="#881337" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx={210} cy={210} r={210} fill="url(#kuyangFlashGrad)" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  kuyangBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: KUYANG_BOX_WIDTH,
    height: KUYANG_BOX_HEIGHT,
    marginLeft: -KUYANG_BOX_WIDTH / 2,
    marginTop: -KUYANG_BOX_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBurstBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 200,
    height: 200,
    marginLeft: -100,
    marginTop: -100,
  },
  flashBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 420,
    height: 420,
    marginLeft: -210,
    marginTop: -210,
  },
});
