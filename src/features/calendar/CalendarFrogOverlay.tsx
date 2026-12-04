import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import {
  ComedyFlySvg,
  ComedyFrogSvg,
  type FrogExpressionMode,
} from '@/components/feedback/ComedyFrogSvg';

interface CalendarFrogOverlayProps {
  playing: boolean;
  onFinish: () => void;
}

const FROG_WIDTH = 176;
const FROG_HEIGHT = Math.round(FROG_WIDTH * (168 / 244));
const FLY_WIDTH = 46;
const FLY_HEIGHT = Math.round(FLY_WIDTH * (40 / 52));

/**
 * Full-screen transparent vignette overlay playing the 5-phase Comedy Frog
 * catching a buzzing fly SPLAT! against the glass screen, chewing, and burping a bubble.
 */
export function CalendarFrogOverlay({ playing, onFinish }: CalendarFrogOverlayProps) {
  if (!playing) return null;
  return <CalendarFrogOverlayContent onFinish={onFinish} />;
}

function CalendarFrogOverlayContent({ onFinish }: { onFinish: () => void }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const [frogMode, setFrogMode] = useState<FrogExpressionMode>('idle');
  const [pupilOffset, setPupilOffset] = useState<{ x: number; y: number }>({ x: -5, y: -4 });
  const [wingUp, setWingUp] = useState(true);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishingRef = useRef(false);

  const frogBaseX = width * 0.5;
  const frogBaseY = height * 0.78;
  // Mouth (0, -45) inside viewBox "-122 -106 244 168" scaled to FROG_WIDTH (176)
  const mouthY = frogBaseY - FROG_HEIGHT * 0.5 + (61 * FROG_WIDTH) / 244;
  const targetX = width * 0.5;
  const targetY = height * 0.36;
  const tongueSpan = Math.max(90, Math.round(mouthY - targetY));

  const overlayOpacity = useSharedValue(0);
  const cameraShakeX = useSharedValue(0);
  const cameraShakeY = useSharedValue(0);

  // Frog squash & stretch
  const frogTranslateY = useSharedValue(0);
  const frogScaleX = useSharedValue(1);
  const frogScaleY = useSharedValue(1);

  // Buzzing Fly
  const flyX = useSharedValue(targetX - 180);
  const flyY = useSharedValue(targetY - 120);
  const flyScaleX = useSharedValue(0.65);
  const flyScaleY = useSharedValue(0.65);
  const flyRotate = useSharedValue(12);
  const flyOpacity = useSharedValue(0);

  // Tongue Beam & Glass Splat
  const tongueProgress = useSharedValue(0);
  const tongueOpacity = useSharedValue(0);
  const splatTipScale = useSharedValue(0.1);
  const splatTipOpacity = useSharedValue(0);
  const splatBadgeScale = useSharedValue(0.2);
  const splatBadgeOpacity = useSharedValue(0);

  // Wet glass smudge sliding down
  const smudgeY = useSharedValue(0);
  const smudgeOpacity = useSharedValue(0);

  // Burp bubble + POP!
  const bubbleX = useSharedValue(0);
  const bubbleY = useSharedValue(0);
  const bubbleScale = useSharedValue(0.1);
  const bubbleOpacity = useSharedValue(0);
  const popScale = useSharedValue(0.3);
  const popOpacity = useSharedValue(0);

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
      flyX.set(targetX);
      flyY.set(targetY);
      flyScaleX.set(1.5);
      flyScaleY.set(1.5);
      flyRotate.set(0);
      flyOpacity.set(withTiming(1, { duration: 350 }));

      const tChew = setTimeout(() => setFrogMode('chew'), 900);
      const tEnd = setTimeout(() => finishAndFadeOut(380), 2200);
      timersRef.current.push(tChew, tEnd);
      return () => clearAllTimers();
    }

    // Fast fly wing flutter
    const wingInterval = setInterval(() => {
      setWingUp((w) => !w);
    }, 75);

    // Phase 1-3 Fly Flight -> Land on Glass Target (0.5w, 0.36h) -> Pulled into Frog Mouth!
    flyX.set(targetX - 180);
    flyY.set(targetY - 115);
    flyScaleX.set(0.65);
    flyScaleY.set(0.65);
    flyRotate.set(12);
    flyOpacity.set(0);

    flyOpacity.set(
      withSequence(
        withTiming(1, { duration: 240 }),
        withTiming(1, { duration: 4000 }),
        withTiming(0, { duration: 180 })
      )
    );

    flyX.set(
      withSequence(
        withTiming(targetX + 76, { duration: 640, easing: Easing.inOut(Easing.sin) }),
        withTiming(targetX - 70, { duration: 540, easing: Easing.inOut(Easing.sin) }),
        withTiming(targetX + 58, { duration: 480, easing: Easing.inOut(Easing.sin) }),
        withTiming(targetX, { duration: 440, easing: Easing.out(Easing.quad) }),
        withTiming(targetX + 3, { duration: 500 }),
        withTiming(targetX, { duration: 600 }),
        withTiming(targetX, { duration: 620 }),
        withTiming(frogBaseX, { duration: 360, easing: Easing.in(Easing.cubic) })
      )
    );

    flyY.set(
      withSequence(
        withTiming(targetY - 96, { duration: 640, easing: Easing.inOut(Easing.sin) }),
        withTiming(targetY - 38, { duration: 540, easing: Easing.inOut(Easing.sin) }),
        withTiming(targetY - 68, { duration: 480, easing: Easing.inOut(Easing.sin) }),
        withTiming(targetY, { duration: 440, easing: Easing.out(Easing.quad) }),
        withTiming(targetY - 2, { duration: 500 }),
        withTiming(targetY, { duration: 600 }),
        withTiming(targetY, { duration: 620 }),
        withTiming(mouthY, { duration: 360, easing: Easing.in(Easing.cubic) })
      )
    );

    flyScaleX.set(
      withSequence(
        withTiming(0.9, { duration: 1180 }),
        withTiming(1.15, { duration: 480 }),
        withTiming(1.8, { duration: 440, easing: Easing.out(Easing.quad) }),
        withTiming(1.8, { duration: 1100 }),
        withTiming(2.05, { duration: 140 }),
        withTiming(1.85, { duration: 480 }),
        withTiming(0.35, { duration: 360 })
      )
    );

    flyScaleY.set(
      withSequence(
        withTiming(0.9, { duration: 1180 }),
        withTiming(1.15, { duration: 480 }),
        withTiming(1.8, { duration: 440, easing: Easing.out(Easing.quad) }),
        withTiming(1.8, { duration: 1100 }),
        withTiming(1.42, { duration: 140 }),
        withTiming(1.55, { duration: 480 }),
        withTiming(0.35, { duration: 360 })
      )
    );

    flyRotate.set(
      withSequence(
        withTiming(-14, { duration: 640 }),
        withTiming(18, { duration: 540 }),
        withTiming(-12, { duration: 480 }),
        withTiming(0, { duration: 440 }),
        withTiming(0, { duration: 1100 }),
        withTiming(12, { duration: 620 })
      )
    );

    // Frog Squash & Stretch Choreography (Idle -> Crouch Aim -> Shoot -> Chew -> Burp)
    frogTranslateY.set(
      withSequence(
        withTiming(0, { duration: 2050 }),
        withTiming(9, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(11, { duration: 700 }),
        withTiming(-6, { duration: 180, easing: Easing.out(Easing.quad) }),
        withTiming(-3, { duration: 680 }),
        withTiming(3, { duration: 280 }),
        withTiming(-1, { duration: 280 }),
        withTiming(3, { duration: 280 }),
        withTiming(-1, { duration: 280 }),
        withTiming(2, { duration: 280 }),
        withTiming(0, { duration: 350 }),
        withTiming(-3, { duration: 240 }),
        withTiming(0, { duration: 400 })
      )
    );

    frogScaleX.set(
      withSequence(
        withTiming(1, { duration: 2050 }),
        withTiming(1.1, { duration: 450 }),
        withTiming(1.11, { duration: 700 }),
        withTiming(0.95, { duration: 180 }),
        withTiming(0.98, { duration: 680 }),
        withTiming(1.04, { duration: 280 }),
        withTiming(0.99, { duration: 280 }),
        withTiming(1.04, { duration: 280 }),
        withTiming(0.99, { duration: 280 }),
        withTiming(1.03, { duration: 280 }),
        withTiming(1, { duration: 350 }),
        withTiming(1.04, { duration: 240 }),
        withTiming(1, { duration: 400 })
      )
    );

    frogScaleY.set(
      withSequence(
        withTiming(1, { duration: 2050 }),
        withTiming(0.88, { duration: 450 }),
        withTiming(0.87, { duration: 700 }),
        withTiming(1.07, { duration: 180 }),
        withTiming(1.03, { duration: 680 }),
        withTiming(0.96, { duration: 280 }),
        withTiming(1.02, { duration: 280 }),
        withTiming(0.96, { duration: 280 }),
        withTiming(1.02, { duration: 280 }),
        withTiming(0.97, { duration: 280 }),
        withTiming(1, { duration: 350 }),
        withTiming(1.03, { duration: 240 }),
        withTiming(1, { duration: 400 })
      )
    );

    // Tongue shoots at 3.22s -> SPLAT at 3.38s -> retracts at 3.92s
    tongueProgress.set(
      withDelay(
        3220,
        withSequence(
          withTiming(1.02, { duration: 150, easing: Easing.out(Easing.cubic) }),
          withTiming(1, { duration: 520 }),
          withTiming(0, { duration: 350, easing: Easing.in(Easing.quad) })
        )
      )
    );
    tongueOpacity.set(
      withDelay(
        3220,
        withSequence(
          withTiming(1, { duration: 60 }),
          withTiming(1, { duration: 920 }),
          withTiming(0, { duration: 80 })
        )
      )
    );

    // Splat tongue tip & "SPLAT!" comic badge
    splatTipOpacity.set(
      withDelay(
        3360,
        withSequence(
          withTiming(1, { duration: 80 }),
          withTiming(1, { duration: 540 }),
          withTiming(0, { duration: 200 })
        )
      )
    );
    splatTipScale.set(
      withDelay(
        3360,
        withSequence(
          withTiming(1.22, { duration: 120, easing: Easing.out(Easing.cubic) }),
          withTiming(1, { duration: 500 }),
          withTiming(0.25, { duration: 200 })
        )
      )
    );

    splatBadgeOpacity.set(
      withDelay(
        3360,
        withSequence(
          withTiming(1, { duration: 140 }),
          withTiming(1, { duration: 420 }),
          withTiming(0, { duration: 320, easing: Easing.out(Easing.quad) })
        )
      )
    );
    splatBadgeScale.set(
      withDelay(
        3360,
        withSequence(
          withTiming(1.15, { duration: 140, easing: Easing.out(Easing.back(1.8)) }),
          withTiming(1.05, { duration: 420 }),
          withTiming(1.3, { duration: 320 })
        )
      )
    );

    // Camera micro-shake on SPLAT! (~3.36s)
    cameraShakeX.set(
      withDelay(
        3360,
        withSequence(
          withTiming(-6, { duration: 75 }),
          withTiming(6, { duration: 75 }),
          withTiming(-4, { duration: 75 }),
          withTiming(3, { duration: 75 }),
          withTiming(0, { duration: 75 })
        )
      )
    );
    cameraShakeY.set(
      withDelay(
        3360,
        withSequence(
          withTiming(5, { duration: 75 }),
          withTiming(-5, { duration: 75 }),
          withTiming(-3, { duration: 75 }),
          withTiming(3, { duration: 75 }),
          withTiming(0, { duration: 75 })
        )
      )
    );

    // Wet glass smudge sliding down after tongue retracts (4.05s -> 6.35s)
    smudgeOpacity.set(
      withDelay(
        4050,
        withSequence(
          withTiming(0.9, { duration: 220 }),
          withTiming(0.55, { duration: 1100 }),
          withTiming(0, { duration: 950, easing: Easing.out(Easing.quad) })
        )
      )
    );
    smudgeY.set(
      withDelay(
        4050,
        withTiming(46, { duration: 2200, easing: Easing.inOut(Easing.quad) })
      )
    );

    // Burp bubble floating from mouth & POP! (5.8s -> 6.85s)
    bubbleOpacity.set(
      withDelay(
        5800,
        withSequence(
          withTiming(0.95, { duration: 200 }),
          withTiming(0.95, { duration: 520 }),
          withTiming(0, { duration: 140 })
        )
      )
    );
    bubbleX.set(
      withDelay(
        5800,
        withSequence(
          withTiming(4, { duration: 240 }),
          withTiming(-6, { duration: 480 }),
          withTiming(-8, { duration: 140 })
        )
      )
    );
    bubbleY.set(
      withDelay(
        5800,
        withSequence(
          withTiming(-22, { duration: 240 }),
          withTiming(-80, { duration: 480 }),
          withTiming(-98, { duration: 140 })
        )
      )
    );
    bubbleScale.set(
      withDelay(
        5800,
        withSequence(
          withTiming(0.85, { duration: 240 }),
          withTiming(1.18, { duration: 480 }),
          withTiming(1.55, { duration: 140 })
        )
      )
    );

    popOpacity.set(
      withDelay(
        6520,
        withSequence(
          withTiming(1, { duration: 140 }),
          withTiming(0, { duration: 260, easing: Easing.out(Easing.quad) })
        )
      )
    );
    popScale.set(
      withDelay(
        6520,
        withSequence(
          withTiming(1.15, { duration: 140 }),
          withTiming(1.45, { duration: 260 })
        )
      )
    );

    // Pupil tracking + expression milestones
    const tP1 = setTimeout(() => setPupilOffset({ x: 5, y: -5 }), 550);
    const tP2 = setTimeout(() => setPupilOffset({ x: -5, y: -2 }), 1150);
    const tP3 = setTimeout(() => setPupilOffset({ x: 0, y: -6 }), 1750);
    const tAim = setTimeout(() => setFrogMode('aim'), 2050);
    const tShoot = setTimeout(() => setFrogMode('shoot'), 3200);
    const tChew = setTimeout(() => {
      setFrogMode('chew');
      setPupilOffset({ x: 0, y: 0 });
    }, 4260);
    const tIdleEnd = setTimeout(() => setFrogMode('idle'), 5820);
    const tFadeOut = setTimeout(() => finishAndFadeOut(460), 6950);

    timersRef.current.push(tP1, tP2, tP3, tAim, tShoot, tChew, tIdleEnd, tFadeOut);

    return () => {
      clearInterval(wingInterval);
      clearAllTimers();
      cancelAnimation(overlayOpacity);
      cancelAnimation(cameraShakeX);
      cancelAnimation(cameraShakeY);
      cancelAnimation(frogTranslateY);
      cancelAnimation(frogScaleX);
      cancelAnimation(frogScaleY);
      cancelAnimation(flyX);
      cancelAnimation(flyY);
      cancelAnimation(flyScaleX);
      cancelAnimation(flyScaleY);
      cancelAnimation(flyRotate);
      cancelAnimation(flyOpacity);
      cancelAnimation(tongueProgress);
      cancelAnimation(tongueOpacity);
      cancelAnimation(splatTipScale);
      cancelAnimation(splatTipOpacity);
      cancelAnimation(splatBadgeScale);
      cancelAnimation(splatBadgeOpacity);
      cancelAnimation(smudgeY);
      cancelAnimation(smudgeOpacity);
      cancelAnimation(bubbleX);
      cancelAnimation(bubbleY);
      cancelAnimation(bubbleScale);
      cancelAnimation(bubbleOpacity);
      cancelAnimation(popScale);
      cancelAnimation(popOpacity);
    };
  }, [
    bubbleOpacity,
    bubbleScale,
    bubbleX,
    bubbleY,
    cameraShakeX,
    cameraShakeY,
    clearAllTimers,
    finishAndFadeOut,
    flyOpacity,
    flyRotate,
    flyScaleX,
    flyScaleY,
    flyX,
    flyY,
    frogBaseX,
    frogScaleX,
    frogScaleY,
    frogTranslateY,
    mouthY,
    overlayOpacity,
    popOpacity,
    popScale,
    reduceMotion,
    smudgeOpacity,
    smudgeY,
    splatBadgeOpacity,
    splatBadgeScale,
    splatTipOpacity,
    splatTipScale,
    targetX,
    targetY,
    tongueOpacity,
    tongueProgress,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const cameraStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cameraShakeX.value }, { translateY: cameraShakeY.value }],
  }));

  const frogStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: frogBaseX },
      { translateY: frogBaseY + frogTranslateY.value },
      { scaleX: frogScaleX.value },
      { scaleY: frogScaleY.value },
    ],
  }));

  const flyStyle = useAnimatedStyle(() => ({
    opacity: flyOpacity.value,
    transform: [
      { translateX: flyX.value },
      { translateY: flyY.value },
      { rotate: `${flyRotate.value}deg` },
      { scaleX: flyScaleX.value },
      { scaleY: flyScaleY.value },
    ],
  }));

  const tongueStyle = useAnimatedStyle(() => {
    const sy = tongueProgress.value;
    const pivotBottomDy = tongueSpan / 2;
    return {
      opacity: tongueOpacity.value,
      transform: [
        { translateX: frogBaseX },
        { translateY: mouthY - tongueSpan / 2 + pivotBottomDy },
        { scaleX: 0.4 + sy * 0.6 },
        { scaleY: sy },
        { translateY: -pivotBottomDy },
      ],
    };
  });

  const splatTipStyle = useAnimatedStyle(() => ({
    opacity: splatTipOpacity.value,
    transform: [
      { translateX: targetX },
      { translateY: targetY },
      { scale: splatTipScale.value },
    ],
  }));

  const splatBadgeStyle = useAnimatedStyle(() => ({
    opacity: splatBadgeOpacity.value,
    transform: [
      { translateX: targetX },
      { translateY: targetY - 64 },
      { scale: splatBadgeScale.value },
      { rotate: '-7deg' },
    ],
  }));

  const smudgeStyle = useAnimatedStyle(() => ({
    opacity: smudgeOpacity.value,
    transform: [
      { translateX: targetX },
      { translateY: targetY + smudgeY.value },
    ],
  }));

  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: bubbleOpacity.value,
    transform: [
      { translateX: frogBaseX + bubbleX.value },
      { translateY: mouthY + bubbleY.value },
      { scale: bubbleScale.value },
    ],
  }));

  const popStyle = useAnimatedStyle(() => ({
    opacity: popOpacity.value,
    transform: [
      { translateX: frogBaseX - 8 },
      { translateY: mouthY - 98 },
      { scale: popScale.value },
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
        accessibilityLabel="Tutup animasi Katak Komedi"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[StyleSheet.absoluteFill, overlayStyle]} pointerEvents="none">
          <Animated.View style={[StyleSheet.absoluteFill, cameraStyle]}>
            {/* Vignette-only translucent teal pond veil */}
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="none"
              style={StyleSheet.absoluteFill}
            >
              <Defs>
                <RadialGradient id={`frogVig-${uid}`} cx="50%" cy="48%" r="72%">
                  <Stop offset="0%" stopColor="#99f6e4" stopOpacity="0.04" />
                  <Stop offset="48%" stopColor="#0d9488" stopOpacity="0.30" />
                  <Stop offset="82%" stopColor="#115e59" stopOpacity="0.68" />
                  <Stop offset="100%" stopColor="#042f2e" stopOpacity="0.86" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="360" height="640" fill={`url(#frogVig-${uid})`} />
            </Svg>

            {/* Cartoon Frog Sitting on Translucent Lily Pad */}
            <Animated.View style={[styles.frogBox, frogStyle]}>
              <ComedyFrogSvg
                size={FROG_WIDTH}
                mode={frogMode}
                pupilOffsetX={pupilOffset.x}
                pupilOffsetY={pupilOffset.y}
                showLilyPad
              />
            </Animated.View>

            {/* Wet Glass Smudge Sliding Slowly Down */}
            <Animated.View style={[styles.smudgeBox, smudgeStyle]}>
              <Svg width={110} height={110} viewBox="-55 -55 110 110">
                <Defs>
                  <RadialGradient id={`smudgeGrad-${uid}`} cx="50%" cy="45%" r="55%">
                    <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
                    <Stop offset="65%" stopColor="#e0f2fe" stopOpacity="0.28" />
                    <Stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Ellipse cx={0} cy={0} rx={46} ry={38} fill={`url(#smudgeGrad-${uid})`} />
                <Circle cx={-22} cy={18} r={10} fill="#ffffff" opacity={0.28} />
                <Circle cx={24} cy={-14} r={8} fill="#ffffff" opacity={0.25} />
                <Path d="M 10 22 Q 14 44 10 52 Q 6 44 10 22 Z" fill="#e0f2fe" opacity={0.45} />
                <Path d="M -16 26 Q -13 42 -16 48 Q -19 42 -16 26 Z" fill="#e0f2fe" opacity={0.4} />
              </Svg>
            </Animated.View>

            {/* Shooting Perspective Tongue Beam */}
            <Animated.View
              style={[
                styles.tongueBox,
                { height: tongueSpan, marginTop: -tongueSpan / 2 },
                tongueStyle,
              ]}
            >
              <Svg width={52} height={tongueSpan} viewBox="0 0 52 100" preserveAspectRatio="none">
                <Defs>
                  <LinearGradient id={`tongueGrad-${uid}`} x1="0" y1="1" x2="0" y2="0">
                    <Stop offset="0%" stopColor="#f43f5e" />
                    <Stop offset="55%" stopColor="#fb7185" />
                    <Stop offset="100%" stopColor="#fda4af" />
                  </LinearGradient>
                </Defs>
                <Path d="M 18 100 L 2 0 L 50 0 L 34 100 Z" fill={`url(#tongueGrad-${uid})`} />
                <Path d="M 24 96 L 20 4 L 26 4 L 28 96 Z" fill="#ffe4e6" opacity={0.5} />
              </Svg>
            </Animated.View>

            {/* Flattened Tongue Tip SPLAT! on Glass */}
            <Animated.View style={[styles.splatTipBox, splatTipStyle]}>
              <Svg width={110} height={110} viewBox="-55 -55 110 110">
                <Path
                  d="M 0 -42 C 26 -44, 46 -26, 44 -2 C 48 22, 28 42, 4 38 C -22 44, -46 26, -44 0 C -48 -24, -24 -40, 0 -42 Z"
                  fill="#fb7185"
                  stroke="#e11d48"
                  strokeWidth={2}
                />
                <G rotation={-24} origin="-14, -14">
                  <Ellipse cx={-14} cy={-14} rx={12} ry={7} fill="#ffe4e6" opacity={0.65} />
                </G>
              </Svg>
            </Animated.View>

            {/* Buzzing Fly */}
            <Animated.View style={[styles.flyBox, flyStyle]}>
              <ComedyFlySvg size={FLY_WIDTH} wingUp={wingUp} />
            </Animated.View>

            {/* Radial Droplets & Comic "SPLAT!" Burst */}
            <Animated.View style={[styles.splatBadgeBox, splatBadgeStyle]}>
              <Svg width={170} height={150} viewBox="-85 -50 170 150">
                <Circle cx={-58} cy={36} r={5.5} fill="#fda4af" />
                <Circle cx={60} cy={40} r={5} fill="#e0f2fe" />
                <Circle cx={-64} cy={82} r={4.5} fill="#e0f2fe" />
                <Circle cx={56} cy={90} r={6} fill="#fda4af" />
                <Circle cx={-18} cy={12} r={4.2} fill="#ffffff" />
                <Path
                  d="M -52 -14 L -32 -22 L 0 -16 L 34 -24 L 54 -12 L 48 12 L 22 18 L -10 14 L -44 20 L -56 2 Z"
                  fill="#fef08a"
                  stroke="#e11d48"
                  strokeWidth={2.8}
                  strokeLinejoin="round"
                />
                <SvgText
                  x={0}
                  y={7}
                  textAnchor="middle"
                  fontWeight="900"
                  fontSize="18"
                  fill="#e11d48"
                >
                  SPLAT!
                </SvgText>
              </Svg>
            </Animated.View>

            {/* Iridescent Burp Bubble & POP! Rays */}
            <Animated.View style={[styles.bubbleBox, bubbleStyle]}>
              <Svg width={30} height={30} viewBox="-15 -15 30 30">
                <Defs>
                  <RadialGradient id={`burpGrad-${uid}`} cx="35%" cy="30%" r="65%">
                    <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                    <Stop offset="45%" stopColor="#bae6fd" stopOpacity="0.45" />
                    <Stop offset="100%" stopColor="#38bdf8" stopOpacity="0.25" />
                  </RadialGradient>
                </Defs>
                <Circle
                  cx={0}
                  cy={0}
                  r={11}
                  fill={`url(#burpGrad-${uid})`}
                  stroke="#e0f2fe"
                  strokeWidth={1.4}
                />
                <G rotation={-35} origin="-3.5, -3.5">
                  <Ellipse cx={-3.5} cy={-3.5} rx={3.2} ry={1.8} fill="#ffffff" opacity={0.9} />
                </G>
              </Svg>
            </Animated.View>

            <Animated.View style={[styles.popBox, popStyle]}>
              <Svg width={44} height={44} viewBox="-22 -22 44 44">
                <Line x1={0} y1={-16} x2={0} y2={-9} stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" />
                <Line x1={0} y1={16} x2={0} y2={9} stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" />
                <Line x1={-16} y1={0} x2={-9} y2={0} stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" />
                <Line x1={16} y1={0} x2={9} y2={0} stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" />
                <Line x1={-11} y1={-11} x2={-6} y2={-6} stroke="#bae6fd" strokeWidth={2} strokeLinecap="round" />
                <Line x1={11} y1={-11} x2={6} y2={-6} stroke="#bae6fd" strokeWidth={2} strokeLinecap="round" />
                <Line x1={-11} y1={11} x2={-6} y2={6} stroke="#bae6fd" strokeWidth={2} strokeLinecap="round" />
                <Line x1={11} y1={11} x2={6} y2={6} stroke="#bae6fd" strokeWidth={2} strokeLinecap="round" />
              </Svg>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  frogBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: FROG_WIDTH,
    height: FROG_HEIGHT,
    marginLeft: -FROG_WIDTH / 2,
    marginTop: -FROG_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smudgeBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 110,
    height: 110,
    marginLeft: -55,
    marginTop: -55,
  },
  tongueBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 52,
    marginLeft: -26,
  },
  splatTipBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 110,
    height: 110,
    marginLeft: -55,
    marginTop: -55,
  },
  flyBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: FLY_WIDTH,
    height: FLY_HEIGHT,
    marginLeft: -FLY_WIDTH / 2,
    marginTop: -FLY_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splatBadgeBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 170,
    height: 150,
    marginLeft: -85,
    marginTop: -24,
  },
  bubbleBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 30,
    height: 30,
    marginLeft: -15,
    marginTop: -15,
  },
  popBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 44,
    height: 44,
    marginLeft: -22,
    marginTop: -22,
  },
});
