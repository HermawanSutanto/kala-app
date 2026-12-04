import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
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
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import {
  SnowmanBodySvg,
  SnowmanCarrotSvg,
  SnowmanHatSvg,
  SnowmanHeadSvg,
  type SnowmanExpressionMode,
} from '@/components/feedback/SnowmanSvg';

interface CalendarSnowmanOverlayProps {
  playing: boolean;
  onFinish: () => void;
}

const WINTER_BG_SNOW = [
  { cx: 40, cy: 90, r: 2.8, fill: '#ffffff' },
  { cx: 125, cy: 170, r: 2.4, fill: '#e0f2fe' },
  { cx: 220, cy: 110, r: 3.0, fill: '#ffffff' },
  { cx: 310, cy: 210, r: 2.2, fill: '#e0f2fe' },
  { cx: 270, cy: 340, r: 2.6, fill: '#ffffff' },
  { cx: 64, cy: 420, r: 2.5, fill: '#e0f2fe' },
];

const GLASS_SPLAT_BLOBS = [
  { cx: -102, cy: -78, r: 22, fill: '#ffffff', opacity: 0.92 },
  { cx: 106, cy: -64, r: 18, fill: '#e0f2fe', opacity: 0.9 },
  { cx: -116, cy: 48, r: 15, fill: '#ffffff', opacity: 0.88 },
  { cx: 112, cy: 76, r: 24, fill: '#ffffff', opacity: 0.92 },
  { cx: 14, cy: -126, r: 14, fill: '#e0f2fe', opacity: 0.85 },
  { cx: -38, cy: 126, r: 16, fill: '#ffffff', opacity: 0.88 },
  { cx: 62, cy: 118, r: 11, fill: '#bae6fd', opacity: 0.85 },
];

const BODY_W = 180;
const BODY_H = 146;
const BODY_BASE_FROM_TOP = 137;
const HEAD_SIZE = 88;
const HAT_W = 84;
const HAT_H = Math.round(HAT_W * (58 / 84));
const CARROT_W = 34;
const CARROT_H = Math.round(CARROT_W * (20 / 34));

/**
 * Full-screen transparent vignette overlay playing the comedic Snowman sneeze ("HATCHIII!")
 * slapping its head, hat, carrot nose & coal buttons against the glass screen before melting down.
 */
export function CalendarSnowmanOverlay({ playing, onFinish }: CalendarSnowmanOverlayProps) {
  if (!playing) return null;
  return <CalendarSnowmanOverlayContent onFinish={onFinish} />;
}

function CalendarSnowmanOverlayContent({ onFinish }: { onFinish: () => void }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const [expression, setExpression] = useState<SnowmanExpressionMode>('normal');
  const [armRaiseDeg, setArmRaiseDeg] = useState(0);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishingRef = useRef(false);

  const bodyBaseX = width * 0.5;
  const bodyBaseY = height * 0.84;
  // Relative offsets matched to SnowmanBodySvg (scale 0.833)
  const headRestY = bodyBaseY - 148;
  const hatRestY = bodyBaseY - 178;
  const carrotRestY = bodyBaseY - 146;

  const overlayOpacity = useSharedValue(0);
  const bgSnowDrift = useSharedValue(0);
  const cameraShakeX = useSharedValue(0);
  const cameraShakeY = useSharedValue(0);

  // Trigger Snowflake landing on carrot nose
  const flakeX = useSharedValue(38);
  const flakeY = useSharedValue(-105);
  const flakeRot = useSharedValue(0);
  const flakeOpacity = useSharedValue(0);

  // Body tilt & squash
  const bodyShiftX = useSharedValue(0);
  const bodyScaleX = useSharedValue(1);
  const bodyScaleY = useSharedValue(1);
  const bodyRotate = useSharedValue(0);

  // Head flight -> Glass SPLAT -> Slide down -> Pop back
  const headX = useSharedValue(bodyBaseX);
  const headY = useSharedValue(headRestY);
  const headScaleX = useSharedValue(1);
  const headScaleY = useSharedValue(1);
  const headRot = useSharedValue(0);
  const headOpacity = useSharedValue(1);

  // Hat flight -> Upper-right glass
  const hatX = useSharedValue(bodyBaseX);
  const hatY = useSharedValue(hatRestY);
  const hatScale = useSharedValue(1);
  const hatRot = useSharedValue(0);
  const hatOpacity = useSharedValue(1);

  // Carrot nose wiggle -> Mid-left glass
  const carrotX = useSharedValue(bodyBaseX + 2);
  const carrotY = useSharedValue(carrotRestY);
  const carrotScale = useSharedValue(1);
  const carrotRot = useSharedValue(0);
  const carrotOpacity = useSharedValue(1);

  // Two detached coal buttons -> lower corners
  const btnOpacity = useSharedValue(0);
  const btnSlideY = useSharedValue(0);

  // HATCHIII! Comic Burst & Speed Lines + Snow Splat + Frothy Smear + Icy Vignette
  const hatchiScale = useSharedValue(0.2);
  const hatchiOpacity = useSharedValue(0);
  const splatY = useSharedValue(0);
  const splatScale = useSharedValue(0.2);
  const splatOpacity = useSharedValue(0);
  const smearScaleY = useSharedValue(0.1);
  const smearOpacity = useSharedValue(0);
  const icyImpactOpacity = useSharedValue(0);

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

    if (reduceMotion) {
      headX.set(bodyBaseX);
      headY.set(height * 0.45);
      headScaleX.set(1.7);
      headScaleY.set(1.7);

      const tSplat = setTimeout(() => setExpression('splat'), 450);
      const tEnd = setTimeout(() => finishAndFadeOut(380), 2200);
      timersRef.current.push(tSplat, tEnd);
      return () => clearAllTimers();
    }

    bgSnowDrift.set(
      withRepeat(withTiming(1, { duration: 4800, easing: Easing.linear }), -1, false)
    );

    // 1. Mischievous snowflake zig-zags onto carrot nose tip (0 -> 1.45s)
    flakeOpacity.set(
      withSequence(
        withTiming(1, { duration: 220 }),
        withTiming(1, { duration: 1050 }),
        withTiming(0, { duration: 260 })
      )
    );
    flakeX.set(
      withSequence(
        withTiming(-12, { duration: 500, easing: Easing.inOut(Easing.sin) }),
        withTiming(14, { duration: 350, easing: Easing.inOut(Easing.sin) }),
        withTiming(2, { duration: 250 }),
        withTiming(18, { duration: 420 })
      )
    );
    flakeY.set(
      withSequence(
        withTiming(-55, { duration: 500 }),
        withTiming(-20, { duration: 350 }),
        withTiming(-2, { duration: 250 }),
        withTiming(-24, { duration: 420 })
      )
    );
    flakeRot.set(withTiming(280, { duration: 1520 }));

    // 2. Carrot itch wiggle -> inhale tilt -> launch mid-left (width * 0.22, height * 0.48) -> slide down -> pop back
    carrotX.set(bodyBaseX + 2);
    carrotY.set(carrotRestY);
    carrotRot.set(
      withSequence(
        withTiming(0, { duration: 450 }),
        withTiming(-10, { duration: 150 }),
        withTiming(11, { duration: 150 }),
        withTiming(-11, { duration: 150 }),
        withTiming(9, { duration: 150 }),
        withTiming(0, { duration: 150 }),
        withTiming(-15, { duration: 1350 }),
        withTiming(-385, { duration: 550, easing: Easing.out(Easing.cubic) }),
        withTiming(-385, { duration: 1850 }),
        withTiming(-360, { duration: 1450 }),
        withTiming(-360, { duration: 500 })
      )
    );
    carrotX.set(
      withDelay(
        1400,
        withSequence(
          withTiming(bodyBaseX - 6, { duration: 1150 }),
          withTiming(width * 0.22, { duration: 550, easing: Easing.out(Easing.cubic) }),
          withTiming(width * 0.22, { duration: 1850 }),
          withTiming(width * 0.21, { duration: 1450 }),
          withTiming(bodyBaseX + 2, { duration: 10 })
        )
      )
    );
    carrotY.set(
      withDelay(
        1400,
        withSequence(
          withTiming(carrotRestY - 12, { duration: 1150 }),
          withTiming(height * 0.48, { duration: 550, easing: Easing.out(Easing.cubic) }),
          withTiming(height * 0.49, { duration: 1850 }),
          withTiming(height * 0.94, { duration: 1450, easing: Easing.in(Easing.quad) }),
          withTiming(carrotRestY, { duration: 10 })
        )
      )
    );
    carrotScale.set(
      withDelay(
        2550,
        withSequence(
          withTiming(2.75, { duration: 550, easing: Easing.out(Easing.cubic) }),
          withTiming(2.65, { duration: 1850 }),
          withTiming(2.65, { duration: 1450 }),
          withTiming(0.2, { duration: 10 }),
          withTiming(1.15, { duration: 280 }),
          withTiming(1, { duration: 220 })
        )
      )
    );
    carrotOpacity.set(
      withDelay(
        6250,
        withSequence(
          withTiming(0, { duration: 150 }),
          withTiming(1, { duration: 300 })
        )
      )
    );

    // 3. Body inhale -> recoil -> frantic headless wiggle -> pop restored!
    bodyRotate.set(
      withSequence(
        withTiming(-1.5, { duration: 700 }),
        withTiming(1, { duration: 700 }),
        withTiming(-4.5, { duration: 1150, easing: Easing.inOut(Easing.sin) }),
        withTiming(-10, { duration: 220 }),
        withTiming(-5, { duration: 250 }),
        withTiming(6, { duration: 480, easing: Easing.inOut(Easing.sin) }),
        withTiming(-6, { duration: 480, easing: Easing.inOut(Easing.sin) }),
        withTiming(6, { duration: 480, easing: Easing.inOut(Easing.sin) }),
        withTiming(-5, { duration: 480, easing: Easing.inOut(Easing.sin) }),
        withTiming(3, { duration: 600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 600 })
      )
    );
    bodyScaleX.set(
      withSequence(
        withTiming(1, { duration: 1400 }),
        withTiming(1.18, { duration: 1150 }),
        withTiming(1.24, { duration: 220 }),
        withTiming(0.96, { duration: 250 }),
        withTiming(1.02, { duration: 3100 }),
        withTiming(1.12, { duration: 280 }),
        withTiming(1, { duration: 240 })
      )
    );
    bodyScaleY.set(
      withSequence(
        withTiming(1, { duration: 1400 }),
        withTiming(1.12, { duration: 1150 }),
        withTiming(0.78, { duration: 220 }),
        withTiming(1.05, { duration: 250 }),
        withTiming(1, { duration: 3100 }),
        withTiming(0.9, { duration: 280 }),
        withTiming(1, { duration: 240 })
      )
    );
    bodyShiftX.set(
      withDelay(
        2550,
        withSequence(
          withTiming(-8, { duration: 220 }),
          withTiming(-4, { duration: 480 }),
          withTiming(4, { duration: 480 }),
          withTiming(-4, { duration: 480 }),
          withTiming(3, { duration: 480 }),
          withTiming(0, { duration: 600 })
        )
      )
    );

    // 4. Head: Inhale tilt back -> Rocket to (0.5w, 0.45h) SPLAT! -> Slide down -> Pop back
    headX.set(bodyBaseX);
    headY.set(headRestY);
    headX.set(
      withSequence(
        withTiming(bodyBaseX, { duration: 1400 }),
        withTiming(bodyBaseX - 8, { duration: 1150 }),
        withTiming(width * 0.5, { duration: 550, easing: Easing.out(Easing.cubic) }),
        withTiming(width * 0.5, { duration: 3300 }),
        withTiming(bodyBaseX, { duration: 10 })
      )
    );
    headY.set(
      withSequence(
        withTiming(headRestY, { duration: 1400 }),
        withTiming(headRestY - 12, { duration: 1150 }),
        withTiming(height * 0.45, { duration: 550, easing: Easing.out(Easing.cubic) }),
        withTiming(height * 0.46, { duration: 1850 }),
        withTiming(height * 0.98, { duration: 1450, easing: Easing.in(Easing.quad) }),
        withTiming(headRestY, { duration: 10 })
      )
    );
    headScaleX.set(
      withDelay(
        2550,
        withSequence(
          withTiming(2.85, { duration: 550, easing: Easing.out(Easing.cubic) }),
          withTiming(3.05, { duration: 140 }),
          withTiming(2.72, { duration: 1710 }),
          withTiming(2.7, { duration: 1450 }),
          withTiming(0.25, { duration: 10 }),
          withTiming(1.16, { duration: 260, easing: Easing.out(Easing.back(1.5)) }),
          withTiming(1, { duration: 220 })
        )
      )
    );
    headScaleY.set(
      withDelay(
        2550,
        withSequence(
          withTiming(2.85, { duration: 550, easing: Easing.out(Easing.cubic) }),
          withTiming(2.45, { duration: 140 }),
          withTiming(2.72, { duration: 1710 }),
          withTiming(2.76, { duration: 1450 }),
          withTiming(0.25, { duration: 10 }),
          withTiming(0.88, { duration: 260 }),
          withTiming(1, { duration: 220 })
        )
      )
    );
    headRot.set(
      withSequence(
        withTiming(0, { duration: 1400 }),
        withTiming(-16, { duration: 1150 }),
        withTiming(-6, { duration: 550 }),
        withTiming(-5, { duration: 1850 }),
        withTiming(2, { duration: 1450 }),
        withTiming(0, { duration: 10 })
      )
    );
    headOpacity.set(
      withDelay(
        6250,
        withSequence(
          withTiming(0, { duration: 150 }),
          withTiming(1, { duration: 260 })
        )
      )
    );

    // 5. Top Hat spinning to Upper-Right glass (0.76w, 0.25h) -> Slide down -> Pop back
    hatX.set(bodyBaseX);
    hatY.set(hatRestY);
    hatX.set(
      withDelay(
        2550,
        withSequence(
          withTiming(width * 0.76, { duration: 580, easing: Easing.out(Easing.cubic) }),
          withTiming(width * 0.76, { duration: 1820 }),
          withTiming(width * 0.78, { duration: 1450 }),
          withTiming(bodyBaseX, { duration: 10 })
        )
      )
    );
    hatY.set(
      withDelay(
        2550,
        withSequence(
          withTiming(height * 0.25, { duration: 580, easing: Easing.out(Easing.cubic) }),
          withTiming(height * 0.26, { duration: 1820 }),
          withTiming(height * 0.94, { duration: 1450, easing: Easing.in(Easing.quad) }),
          withTiming(hatRestY, { duration: 10 })
        )
      )
    );
    hatScale.set(
      withDelay(
        2550,
        withSequence(
          withTiming(2.3, { duration: 580, easing: Easing.out(Easing.cubic) }),
          withTiming(2.25, { duration: 1820 }),
          withTiming(2.25, { duration: 1450 }),
          withTiming(0.25, { duration: 10 }),
          withTiming(1.12, { duration: 260 }),
          withTiming(1, { duration: 220 })
        )
      )
    );
    hatRot.set(
      withDelay(
        2550,
        withSequence(
          withTiming(382, { duration: 580, easing: Easing.out(Easing.cubic) }),
          withTiming(382, { duration: 1820 }),
          withTiming(405, { duration: 1450 }),
          withTiming(360, { duration: 10 })
        )
      )
    );
    hatOpacity.set(
      withDelay(
        6250,
        withSequence(
          withTiming(0, { duration: 150 }),
          withTiming(1, { duration: 260 })
        )
      )
    );

    // 6. Coal buttons plastered to glass corners + snow splat + frosty smear + "HATCHIII!"
    hatchiOpacity.set(
      withDelay(
        2540,
        withSequence(
          withTiming(1, { duration: 140 }),
          withTiming(1, { duration: 420 }),
          withTiming(0, { duration: 260 })
        )
      )
    );
    hatchiScale.set(
      withDelay(
        2540,
        withSequence(
          withTiming(1.15, { duration: 160, easing: Easing.out(Easing.back(1.8)) }),
          withTiming(1.32, { duration: 660 })
        )
      )
    );

    splatOpacity.set(
      withDelay(
        3040,
        withSequence(
          withTiming(0.95, { duration: 140 }),
          withTiming(0.88, { duration: 1760 }),
          withTiming(0.35, { duration: 1300 }),
          withTiming(0, { duration: 200 })
        )
      )
    );
    splatScale.set(
      withDelay(
        3040,
        withSequence(
          withTiming(1.1, { duration: 140 }),
          withTiming(1, { duration: 3260 })
        )
      )
    );
    splatY.set(
      withDelay(
        4950,
        withTiming(height * 0.48, { duration: 1450, easing: Easing.in(Easing.quad) })
      )
    );

    btnOpacity.set(
      withDelay(
        3040,
        withSequence(
          withTiming(1, { duration: 120 }),
          withTiming(1, { duration: 2950 }),
          withTiming(0, { duration: 250 })
        )
      )
    );
    btnSlideY.set(
      withDelay(
        4950,
        withTiming(height * 0.3, { duration: 1400, easing: Easing.in(Easing.quad) })
      )
    );

    smearOpacity.set(
      withDelay(
        4850,
        withSequence(
          withTiming(0.65, { duration: 500 }),
          withTiming(0.45, { duration: 800 }),
          withTiming(0, { duration: 500 })
        )
      )
    );
    smearScaleY.set(
      withDelay(
        4850,
        withTiming(1, { duration: 1450, easing: Easing.out(Easing.quad) })
      )
    );

    icyImpactOpacity.set(
      withDelay(
        3040,
        withSequence(
          withTiming(0.95, { duration: 140 }),
          withTiming(0.35, { duration: 1200 }),
          withTiming(0, { duration: 1900 })
        )
      )
    );

    // Camera Shake at SPLAT! (3.04s)
    cameraShakeX.set(
      withDelay(
        3040,
        withSequence(
          withTiming(-6, { duration: 70 }),
          withTiming(6, { duration: 70 }),
          withTiming(-4, { duration: 70 }),
          withTiming(3, { duration: 70 }),
          withTiming(0, { duration: 70 })
        )
      )
    );
    cameraShakeY.set(
      withDelay(
        3040,
        withSequence(
          withTiming(5, { duration: 70 }),
          withTiming(-4, { duration: 70 }),
          withTiming(-3, { duration: 70 }),
          withTiming(2, { duration: 70 }),
          withTiming(0, { duration: 70 })
        )
      )
    );

    // Facial & frantic arm wave milestones
    const tInhale = setTimeout(() => {
      setExpression('inhale');
      setArmRaiseDeg(28);
    }, 1420);
    const tSneeze = setTimeout(() => {
      setExpression('sneeze');
      setArmRaiseDeg(-30);
    }, 2550);
    const tSplat = setTimeout(() => {
      setExpression('splat');
      setArmRaiseDeg(55);
    }, 3060);
    const tArmWave1 = setTimeout(() => setArmRaiseDeg(32), 3600);
    const tArmWave2 = setTimeout(() => setArmRaiseDeg(58), 4150);
    const tArmWave3 = setTimeout(() => setArmRaiseDeg(34), 4700);
    const tArmWave4 = setTimeout(() => setArmRaiseDeg(52), 5250);
    const tRestore = setTimeout(() => {
      setExpression('normal');
      setArmRaiseDeg(0);
    }, 6420);
    const tFadeOut = setTimeout(() => finishAndFadeOut(460), 7050);

    timersRef.current.push(
      tInhale,
      tSneeze,
      tSplat,
      tArmWave1,
      tArmWave2,
      tArmWave3,
      tArmWave4,
      tRestore,
      tFadeOut
    );

    return () => {
      clearAllTimers();
      cancelAnimation(overlayOpacity);
      cancelAnimation(bgSnowDrift);
      cancelAnimation(cameraShakeX);
      cancelAnimation(cameraShakeY);
      cancelAnimation(flakeX);
      cancelAnimation(flakeY);
      cancelAnimation(flakeRot);
      cancelAnimation(flakeOpacity);
      cancelAnimation(bodyShiftX);
      cancelAnimation(bodyScaleX);
      cancelAnimation(bodyScaleY);
      cancelAnimation(bodyRotate);
      cancelAnimation(headX);
      cancelAnimation(headY);
      cancelAnimation(headScaleX);
      cancelAnimation(headScaleY);
      cancelAnimation(headRot);
      cancelAnimation(headOpacity);
      cancelAnimation(hatX);
      cancelAnimation(hatY);
      cancelAnimation(hatScale);
      cancelAnimation(hatRot);
      cancelAnimation(hatOpacity);
      cancelAnimation(carrotX);
      cancelAnimation(carrotY);
      cancelAnimation(carrotScale);
      cancelAnimation(carrotRot);
      cancelAnimation(carrotOpacity);
      cancelAnimation(btnOpacity);
      cancelAnimation(btnSlideY);
      cancelAnimation(hatchiScale);
      cancelAnimation(hatchiOpacity);
      cancelAnimation(splatY);
      cancelAnimation(splatScale);
      cancelAnimation(splatOpacity);
      cancelAnimation(smearScaleY);
      cancelAnimation(smearOpacity);
      cancelAnimation(icyImpactOpacity);
    };
  }, [
    bgSnowDrift,
    bodyBaseX,
    bodyRotate,
    bodyScaleX,
    bodyScaleY,
    bodyShiftX,
    btnOpacity,
    btnSlideY,
    cameraShakeX,
    cameraShakeY,
    carrotOpacity,
    carrotRestY,
    carrotRot,
    carrotScale,
    carrotX,
    carrotY,
    clearAllTimers,
    finishAndFadeOut,
    flakeOpacity,
    flakeRot,
    flakeX,
    flakeY,
    hatOpacity,
    hatRestY,
    hatRot,
    hatScale,
    hatX,
    hatY,
    hatchiOpacity,
    hatchiScale,
    headOpacity,
    headRestY,
    headRot,
    headScaleX,
    headScaleY,
    headX,
    headY,
    height,
    icyImpactOpacity,
    overlayOpacity,
    reduceMotion,
    smearOpacity,
    smearScaleY,
    splatOpacity,
    splatScale,
    splatY,
    width,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const cameraStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cameraShakeX.value }, { translateY: cameraShakeY.value }],
  }));

  const bgSnowStyle = useAnimatedStyle(() => ({
    opacity: 0.72,
    transform: [
      { translateX: -bgSnowDrift.value * 14 },
      { translateY: bgSnowDrift.value * 36 },
    ],
  }));

  const icyStyle = useAnimatedStyle(() => ({
    opacity: icyImpactOpacity.value,
  }));

  const bodyStyle = useAnimatedStyle(() => {
    const pivotBottomDy = BODY_BASE_FROM_TOP - BODY_H / 2;
    return {
      transform: [
        { translateX: bodyBaseX + bodyShiftX.value },
        { translateY: bodyBaseY + pivotBottomDy },
        { rotate: `${bodyRotate.value}deg` },
        { scaleX: bodyScaleX.value },
        { scaleY: bodyScaleY.value },
        { translateY: -pivotBottomDy },
      ],
    };
  });

  const headStyle = useAnimatedStyle(() => ({
    opacity: headOpacity.value,
    transform: [
      { translateX: headX.value },
      { translateY: headY.value },
      { rotate: `${headRot.value}deg` },
      { scaleX: headScaleX.value },
      { scaleY: headScaleY.value },
    ],
  }));

  const hatStyle = useAnimatedStyle(() => ({
    opacity: hatOpacity.value,
    transform: [
      { translateX: hatX.value },
      { translateY: hatY.value },
      { rotate: `${hatRot.value}deg` },
      { scale: hatScale.value },
    ],
  }));

  const carrotStyle = useAnimatedStyle(() => ({
    opacity: carrotOpacity.value,
    transform: [
      { translateX: carrotX.value },
      { translateY: carrotY.value },
      { rotate: `${carrotRot.value}deg` },
      { scale: carrotScale.value },
    ],
  }));

  const flakeStyle = useAnimatedStyle(() => ({
    opacity: flakeOpacity.value,
    transform: [
      { translateX: bodyBaseX + 26 + flakeX.value },
      { translateY: carrotRestY + flakeY.value },
      { rotate: `${flakeRot.value}deg` },
    ],
  }));

  const hatchiStyle = useAnimatedStyle(() => ({
    opacity: hatchiOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.34 },
      { scale: hatchiScale.value },
      { rotate: '-5deg' },
    ],
  }));

  const splatStyle = useAnimatedStyle(() => ({
    opacity: splatOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.47 + splatY.value },
      { scale: splatScale.value },
    ],
  }));

  const btnLeftStyle = useAnimatedStyle(() => ({
    opacity: btnOpacity.value,
    transform: [
      { translateX: width * 0.19 },
      { translateY: height * 0.67 + btnSlideY.value },
      { scale: 2.7 },
    ],
  }));

  const btnRightStyle = useAnimatedStyle(() => ({
    opacity: btnOpacity.value,
    transform: [
      { translateX: width * 0.81 },
      { translateY: height * 0.62 + btnSlideY.value },
      { scale: 2.5 },
    ],
  }));

  const smearStyle = useAnimatedStyle(() => ({
    opacity: smearOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.6 },
      { scaleY: smearScaleY.value },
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
        accessibilityLabel="Tutup animasi Snowman Bersin"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[StyleSheet.absoluteFill, overlayStyle]} pointerEvents="none">
          <Animated.View style={[StyleSheet.absoluteFill, cameraStyle]}>
            {/* Vignette-only translucent winter veil */}
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="none"
              style={StyleSheet.absoluteFill}
            >
              <Defs>
                <RadialGradient id={`snowVig-${uid}`} cx="50%" cy="48%" r="72%">
                  <Stop offset="0%" stopColor="#18335e" stopOpacity="0.06" />
                  <Stop offset="48%" stopColor="#18335e" stopOpacity="0.34" />
                  <Stop offset="82%" stopColor="#0f2144" stopOpacity="0.72" />
                  <Stop offset="100%" stopColor="#0b1730" stopOpacity="0.88" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="360" height="640" fill={`url(#snowVig-${uid})`} />
            </Svg>

            {/* Falling Snow Particles */}
            <Animated.View style={[StyleSheet.absoluteFill, bgSnowStyle]}>
              <Svg
                width={width}
                height={height}
                viewBox="0 0 360 640"
                preserveAspectRatio="xMidYMid slice"
              >
                {WINTER_BG_SNOW.map((fl, idx) => (
                  <Circle key={`sn-${idx}`} cx={fl.cx} cy={fl.cy} r={fl.r} fill={fl.fill} />
                ))}
              </Svg>
            </Animated.View>

            {/* Snowman Body Grounded at Lower Center */}
            <Animated.View style={[styles.bodyBox, bodyStyle]}>
              <SnowmanBodySvg width={BODY_W} height={BODY_H} armRaiseDeg={armRaiseDeg} />
            </Animated.View>

            {/* Icy Glass Impact Vignette & Frothy Smear */}
            <Animated.View style={[StyleSheet.absoluteFill, icyStyle]}>
              <Svg
                width={width}
                height={height}
                viewBox="0 0 360 640"
                preserveAspectRatio="none"
                style={StyleSheet.absoluteFill}
              >
                <Defs>
                  <RadialGradient id={`icyImp-${uid}`} cx="50%" cy="50%" r="65%">
                    <Stop offset="45%" stopColor="#e0f2fe" stopOpacity="0" />
                    <Stop offset="85%" stopColor="#bae6fd" stopOpacity="0.32" />
                    <Stop offset="100%" stopColor="#ffffff" stopOpacity="0.65" />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="360" height="640" fill={`url(#icyImp-${uid})`} />
              </Svg>
            </Animated.View>

            <Animated.View style={[styles.smearBox, smearStyle]}>
              <Svg width={180} height={280} viewBox="0 0 180 280">
                <Defs>
                  <LinearGradient id={`smearG-${uid}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                    <Stop offset="40%" stopColor="#e0f2fe" stopOpacity="0.35" />
                    <Stop offset="100%" stopColor="#ffffff" stopOpacity="0.55" />
                  </LinearGradient>
                </Defs>
                <Rect x={10} y={0} width={160} height={270} rx={80} fill={`url(#smearG-${uid})`} />
              </Svg>
            </Animated.View>

            {/* Snow Splat Blobs */}
            <Animated.View style={[styles.splatBox, splatStyle]}>
              <Svg width={290} height={290} viewBox="-145 -145 290 290">
                {GLASS_SPLAT_BLOBS.map((sb, idx) => (
                  <Circle
                    key={`splb-${idx}`}
                    cx={sb.cx}
                    cy={sb.cy}
                    r={sb.r}
                    fill={sb.fill}
                    opacity={sb.opacity}
                  />
                ))}
              </Svg>
            </Animated.View>

            {/* Detached Coal Buttons Plastered to Corners */}
            <Animated.View style={[styles.btnBox, btnLeftStyle]}>
              <Svg width={16} height={16} viewBox="-8 -8 16 16">
                <Circle cx={0} cy={0} r={5} fill="#0f172a" />
                <Circle cx={-1.5} cy={-1.5} r={1.4} fill="#64748b" />
              </Svg>
            </Animated.View>
            <Animated.View style={[styles.btnBox, btnRightStyle]}>
              <Svg width={16} height={16} viewBox="-8 -8 16 16">
                <Circle cx={0} cy={0} r={5.4} fill="#0f172a" />
                <Circle cx={-1.5} cy={-1.5} r={1.4} fill="#64748b" />
              </Svg>
            </Animated.View>

            {/* Flying / Stuck Snowman Head */}
            <Animated.View style={[styles.headBox, headStyle]}>
              <SnowmanHeadSvg size={HEAD_SIZE} expression={expression} />
            </Animated.View>

            {/* Flying / Stuck Carrot Nose */}
            <Animated.View style={[styles.carrotBox, carrotStyle]}>
              <SnowmanCarrotSvg size={CARROT_W} />
            </Animated.View>

            {/* Flying / Stuck Top Hat */}
            <Animated.View style={[styles.hatBox, hatStyle]}>
              <SnowmanHatSvg size={HAT_W} />
            </Animated.View>

            {/* Trigger Snowflake on Carrot Tip */}
            <Animated.View style={[styles.flakeBox, flakeStyle]}>
              <Svg width={22} height={22} viewBox="-11 -11 22 22">
                <Path
                  d="M 0 -8 L 0 8 M -8 0 L 8 0 M -5.5 -5.5 L 5.5 5.5 M 5.5 -5.5 L -5.5 5.5"
                  stroke="#e0f2fe"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
                <Circle cx={0} cy={0} r={2.2} fill="#ffffff" />
              </Svg>
            </Animated.View>

            {/* Comic "HATCHIII!" Starburst & Speed Lines */}
            <Animated.View style={[styles.hatchiBox, hatchiStyle]}>
              <Svg width={260} height={180} viewBox="-130 -90 260 180">
                <Line x1={-120} y1={-75} x2={-62} y2={-38} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
                <Line x1={120} y1={-75} x2={62} y2={-38} stroke="#bae6fd" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
                <Line x1={-125} y1={48} x2={-65} y2={24} stroke="#bae6fd" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
                <Line x1={125} y1={48} x2={65} y2={24} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
                <Path
                  d="M -112 -22 L -84 -36 L -54 -26 L -18 -42 L 22 -26 L 62 -38 L 96 -20 L 116 2 L 94 24 L 58 34 L 16 24 L -24 38 L -64 24 L -102 30 L -118 4 Z"
                  fill="#fef08a"
                  stroke="#ea580c"
                  strokeWidth={4}
                  strokeLinejoin="round"
                />
                <SvgText
                  x={0}
                  y={9}
                  textAnchor="middle"
                  fontWeight="900"
                  fontSize="26"
                  fill="#dc2626"
                >
                  HATCHIII!
                </SvgText>
              </Svg>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bodyBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: BODY_W,
    height: BODY_H,
    marginLeft: -BODY_W / 2,
    marginTop: -BODY_BASE_FROM_TOP,
  },
  smearBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 180,
    height: 280,
    marginLeft: -90,
    marginTop: -140,
  },
  splatBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 290,
    height: 290,
    marginLeft: -145,
    marginTop: -145,
  },
  btnBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 16,
    height: 16,
    marginLeft: -8,
    marginTop: -8,
  },
  headBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: HEAD_SIZE,
    height: HEAD_SIZE,
    marginLeft: -HEAD_SIZE / 2,
    marginTop: -HEAD_SIZE / 2,
  },
  carrotBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: CARROT_W,
    height: CARROT_H,
    marginLeft: -4,
    marginTop: -CARROT_H / 2,
  },
  hatBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: HAT_W,
    height: HAT_H,
    marginLeft: -HAT_W / 2,
    marginTop: -HAT_H * 0.78,
  },
  flakeBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 22,
    height: 22,
    marginLeft: -11,
    marginTop: -11,
  },
  hatchiBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 260,
    height: 180,
    marginLeft: -130,
    marginTop: -90,
  },
});
