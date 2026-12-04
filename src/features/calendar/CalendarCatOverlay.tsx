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
import Svg, { Circle, Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';

import {
  CatPawSvg,
  OrangeCatSvg,
  type CatExpressionMode,
} from '@/components/feedback/OrangeCatSvg';

interface CalendarCatOverlayProps {
  playing: boolean;
  onFinish: () => void;
}

const BOKEH_DOTS = [
  { cx: 68, cy: 148, r: 28, fill: '#f472b6', opacity: 0.14 },
  { cx: 294, cy: 112, r: 34, fill: '#fb923c', opacity: 0.14 },
  { cx: 312, cy: 368, r: 26, fill: '#fde68a', opacity: 0.12 },
  { cx: 48, cy: 432, r: 32, fill: '#c084fc', opacity: 0.12 },
];

const TWILIGHT_STARS = [
  { cx: 44, cy: 64, r: 1.8 },
  { cx: 132, cy: 42, r: 1.5 },
  { cx: 242, cy: 78, r: 2.0 },
  { cx: 318, cy: 54, r: 1.6 },
  { cx: 38, cy: 316, r: 1.5 },
  { cx: 326, cy: 412, r: 1.4 },
];

const BURST_STARS = [
  { cx: 46, cy: -118, r: 5 },
  { cx: 118, cy: -46, r: 4.5 },
  { cx: 118, cy: 46, r: 5 },
  { cx: 46, cy: 118, r: 4.5 },
  { cx: -46, cy: 118, r: 5 },
  { cx: -118, cy: 46, r: 4.5 },
  { cx: -118, cy: -46, r: 5 },
  { cx: -46, cy: -118, r: 4.5 },
];

const CAT_WIDTH = 246;
const CAT_HEIGHT = Math.round(CAT_WIDTH * (254 / 276));
const PAW_SIZE = 100;
const PAW_HEIGHT = Math.round(PAW_SIZE * (226 / 100));
// Main heart toe bean (0, 0) in viewBox "-50 -54 100 226" sits 54px below top edge
const PAW_ORIGIN_TOP = 54;

/**
 * Full-screen transparent vignette overlay playing the playful Orange Cat
 * peeking up and slapping a soft fluffy paw onto the center of the screen.
 */
export function CalendarCatOverlay({ playing, onFinish }: CalendarCatOverlayProps) {
  if (!playing) return null;
  return <CalendarCatOverlayContent onFinish={onFinish} />;
}

function CalendarCatOverlayContent({ onFinish }: { onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const [catMode, setCatMode] = useState<CatExpressionMode>('peek');
  const [blinking, setBlinking] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishingRef = useRef(false);

  const overlayOpacity = useSharedValue(0);
  const twinkle = useSharedValue(0);

  // Peeking cat position
  const catOffsetY = useSharedValue(230);

  // Pouncing fluffy paw centered on (0, 0) main toe bean
  const pawX = useSharedValue(width * 0.8);
  const pawY = useSharedValue(height * 1.15);
  const pawScale = useSharedValue(0.75);
  const pawRotate = useSharedValue(-22);
  const pawOpacity = useSharedValue(0);
  const pawShakeX = useSharedValue(0);
  const pawShakeY = useSharedValue(0);

  // Screen boop impacts at (0.5w, 0.5h)
  const ripple1Scale = useSharedValue(0.2);
  const ripple1Opacity = useSharedValue(0);
  const ripple2Scale = useSharedValue(0.2);
  const ripple2Opacity = useSharedValue(0);
  const burstScale = useSharedValue(0.35);
  const burstRotate = useSharedValue(0);
  const burstOpacity = useSharedValue(0);
  const boopFlashScale = useSharedValue(0.5);
  const boopFlashOpacity = useSharedValue(0);
  const trailY = useSharedValue(0);
  const trailOpacity = useSharedValue(0);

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
      catOffsetY.set(20);
      pawX.set(width * 0.5);
      pawY.set(height * 0.48);
      pawScale.set(2.2);
      pawRotate.set(0);
      pawOpacity.set(withDelay(350, withTiming(1, { duration: 350 })));

      const tHappy = setTimeout(() => setCatMode('happy'), 1000);
      const tEnd = setTimeout(() => finishAndFadeOut(380), 2200);
      timersRef.current.push(tHappy, tEnd);
      return () => clearAllTimers();
    }

    // Cat peeking animation from bottom edge
    catOffsetY.set(230);
    catOffsetY.set(
      withSequence(
        withTiming(92, { duration: 850, easing: Easing.out(Easing.cubic) }),
        withTiming(46, { duration: 850, easing: Easing.out(Easing.quad) }),
        withTiming(14, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withTiming(14, { duration: 1100 }),
        withTiming(24, { duration: 350, easing: Easing.out(Easing.quad) }),
        withTiming(24, { duration: 1350 }),
        withTiming(70, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withTiming(240, { duration: 850, easing: Easing.in(Easing.cubic) })
      )
    );

    // Paw trajectory: prepare bottom-right -> BOOP dead-center (0.5w, 0.5h) -> retreat
    pawX.set(width * 0.8);
    pawY.set(height * 1.15);
    pawScale.set(0.75);
    pawRotate.set(-22);
    pawOpacity.set(0);

    pawX.set(
      withDelay(
        2500,
        withSequence(
          withTiming(width * 0.74, { duration: 650, easing: Easing.out(Easing.quad) }),
          withTiming(width * 0.74, { duration: 350 }),
          withTiming(width * 0.5, { duration: 420, easing: Easing.out(Easing.cubic) }),
          withTiming(width * 0.5, { duration: 1380 }),
          withTiming(width * 0.55, { duration: 850, easing: Easing.inOut(Easing.quad) }),
          withTiming(width * 0.72, { duration: 850, easing: Easing.in(Easing.cubic) })
        )
      )
    );

    pawY.set(
      withDelay(
        2500,
        withSequence(
          withTiming(height * 0.86, { duration: 650, easing: Easing.out(Easing.quad) }),
          withTiming(height * 0.86, { duration: 350 }),
          withTiming(height * 0.5, { duration: 420, easing: Easing.out(Easing.cubic) }),
          withTiming(height * 0.5, { duration: 1380 }),
          withTiming(height * 0.74, { duration: 850, easing: Easing.inOut(Easing.quad) }),
          withTiming(height * 1.18, { duration: 850, easing: Easing.in(Easing.cubic) })
        )
      )
    );

    pawScale.set(
      withDelay(
        2500,
        withSequence(
          withTiming(0.95, { duration: 650, easing: Easing.out(Easing.quad) }),
          withTiming(0.95, { duration: 350 }),
          withTiming(3.3, { duration: 420, easing: Easing.out(Easing.cubic) }),
          withTiming(3.52, { duration: 240, easing: Easing.out(Easing.quad) }),
          withTiming(3.38, { duration: 1140 }),
          withTiming(1.85, { duration: 850, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.9, { duration: 850, easing: Easing.in(Easing.quad) })
        )
      )
    );

    pawRotate.set(
      withDelay(
        2500,
        withSequence(
          withTiming(-16, { duration: 650, easing: Easing.out(Easing.quad) }),
          withTiming(-16, { duration: 350 }),
          withTiming(0, { duration: 420, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 1380 }),
          withTiming(-14, { duration: 1700, easing: Easing.inOut(Easing.quad) })
        )
      )
    );

    pawOpacity.set(
      withDelay(
        2500,
        withSequence(
          withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 3930 }),
          withTiming(0, { duration: 650, easing: Easing.out(Easing.quad) })
        )
      )
    );

    // Gentle boop shake right at glass slap (~3.92s)
    pawShakeX.set(
      withDelay(
        3920,
        withSequence(
          withTiming(-2.4, { duration: 90 }),
          withTiming(2.4, { duration: 90 }),
          withTiming(-1.8, { duration: 90 }),
          withTiming(1.5, { duration: 90 }),
          withTiming(0, { duration: 90 })
        )
      )
    );
    pawShakeY.set(
      withDelay(
        3920,
        withSequence(
          withTiming(-2, { duration: 90 }),
          withTiming(1.8, { duration: 90 }),
          withTiming(1.4, { duration: 90 }),
          withTiming(-1.2, { duration: 90 }),
          withTiming(0, { duration: 90 })
        )
      )
    );

    // Twin glass ripple rings + comic burst + cream-pink boop flash (~3.9s)
    ripple1Opacity.set(
      withDelay(
        3900,
        withSequence(
          withTiming(0.85, { duration: 160 }),
          withTiming(0, { duration: 840, easing: Easing.out(Easing.quad) })
        )
      )
    );
    ripple1Scale.set(
      withDelay(
        3900,
        withSequence(
          withTiming(0.55, { duration: 160 }),
          withTiming(1.75, { duration: 840, easing: Easing.out(Easing.quad) })
        )
      )
    );

    ripple2Opacity.set(
      withDelay(
        4050,
        withSequence(
          withTiming(0.7, { duration: 160 }),
          withTiming(0, { duration: 920, easing: Easing.out(Easing.quad) })
        )
      )
    );
    ripple2Scale.set(
      withDelay(
        4050,
        withSequence(
          withTiming(0.5, { duration: 160 }),
          withTiming(2.0, { duration: 920, easing: Easing.out(Easing.quad) })
        )
      )
    );

    burstOpacity.set(
      withDelay(
        3900,
        withSequence(
          withTiming(0.95, { duration: 200 }),
          withTiming(0, { duration: 900, easing: Easing.out(Easing.quad) })
        )
      )
    );
    burstScale.set(
      withDelay(
        3900,
        withSequence(
          withTiming(1.0, { duration: 200, easing: Easing.out(Easing.quad) }),
          withTiming(1.38, { duration: 900, easing: Easing.out(Easing.quad) })
        )
      )
    );
    burstRotate.set(
      withDelay(
        3900,
        withSequence(
          withTiming(6, { duration: 200 }),
          withTiming(14, { duration: 900 })
        )
      )
    );

    boopFlashOpacity.set(
      withDelay(
        3900,
        withSequence(
          withTiming(0.68, { duration: 260, easing: Easing.out(Easing.quad) }),
          withTiming(0.24, { duration: 540, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 600, easing: Easing.out(Easing.quad) })
        )
      )
    );
    boopFlashScale.set(
      withDelay(
        3900,
        withSequence(
          withTiming(1.08, { duration: 260 }),
          withTiming(1.35, { duration: 1140, easing: Easing.out(Easing.quad) })
        )
      )
    );

    // Sparkle trail when retracting paw (~5.4s)
    trailOpacity.set(
      withDelay(
        5350,
        withSequence(
          withTiming(0.9, { duration: 320 }),
          withTiming(0, { duration: 880, easing: Easing.out(Easing.quad) })
        )
      )
    );
    trailY.set(withDelay(5350, withTiming(42, { duration: 1200, easing: Easing.out(Easing.quad) })));

    // Cute facial expression timeline
    const tBlinkOn = setTimeout(() => setBlinking(true), 1180);
    const tBlinkOff = setTimeout(() => setBlinking(false), 1350);
    const tLock = setTimeout(() => setCatMode('lock'), 2050);
    const tHappy = setTimeout(() => setCatMode('happy'), 5400);
    const tFadeOut = setTimeout(() => finishAndFadeOut(460), 7100);

    timersRef.current.push(tBlinkOn, tBlinkOff, tLock, tHappy, tFadeOut);

    return () => {
      clearAllTimers();
      cancelAnimation(overlayOpacity);
      cancelAnimation(twinkle);
      cancelAnimation(catOffsetY);
      cancelAnimation(pawX);
      cancelAnimation(pawY);
      cancelAnimation(pawScale);
      cancelAnimation(pawRotate);
      cancelAnimation(pawOpacity);
      cancelAnimation(pawShakeX);
      cancelAnimation(pawShakeY);
      cancelAnimation(ripple1Scale);
      cancelAnimation(ripple1Opacity);
      cancelAnimation(ripple2Scale);
      cancelAnimation(ripple2Opacity);
      cancelAnimation(burstScale);
      cancelAnimation(burstRotate);
      cancelAnimation(burstOpacity);
      cancelAnimation(boopFlashScale);
      cancelAnimation(boopFlashOpacity);
      cancelAnimation(trailY);
      cancelAnimation(trailOpacity);
    };
  }, [
    boopFlashOpacity,
    boopFlashScale,
    burstOpacity,
    burstRotate,
    burstScale,
    catOffsetY,
    clearAllTimers,
    finishAndFadeOut,
    height,
    overlayOpacity,
    pawOpacity,
    pawRotate,
    pawScale,
    pawShakeX,
    pawShakeY,
    pawX,
    pawY,
    reduceMotion,
    ripple1Opacity,
    ripple1Scale,
    ripple2Opacity,
    ripple2Scale,
    trailOpacity,
    trailY,
    twinkle,
    width,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const starStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + twinkle.value * 0.55,
  }));

  const catStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: width * 0.5 },
      { translateY: height - CAT_HEIGHT + catOffsetY.value },
    ],
  }));

  const pawStageStyle = useAnimatedStyle(() => ({
    opacity: pawOpacity.value,
    transform: [
      { translateX: pawX.value + pawShakeX.value },
      { translateY: pawY.value + pawShakeY.value },
      { rotate: `${pawRotate.value}deg` },
      { scale: pawScale.value },
    ],
  }));

  const ripple1Style = useAnimatedStyle(() => ({
    opacity: ripple1Opacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: ripple1Scale.value },
    ],
  }));

  const ripple2Style = useAnimatedStyle(() => ({
    opacity: ripple2Opacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: ripple2Scale.value },
    ],
  }));

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: burstScale.value },
      { rotate: `${burstRotate.value}deg` },
    ],
  }));

  const trailStyle = useAnimatedStyle(() => ({
    opacity: trailOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 + trailY.value },
    ],
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: boopFlashOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: boopFlashScale.value },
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
        accessibilityLabel="Tutup animasi Kucing Oranye"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[StyleSheet.absoluteFill, overlayStyle]} pointerEvents="none">
          {/* Vignette-only warm cozy twilight veil */}
          <Svg
            width={width}
            height={height}
            viewBox="0 0 360 640"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <RadialGradient id="catVignette" cx="50%" cy="48%" r="72%">
                <Stop offset="0%" stopColor="#2b1c3d" stopOpacity="0.05" />
                <Stop offset="48%" stopColor="#48293b" stopOpacity="0.34" />
                <Stop offset="82%" stopColor="#23142e" stopOpacity="0.72" />
                <Stop offset="100%" stopColor="#120b1d" stopOpacity="0.86" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="360" height="640" fill="url(#catVignette)" />
          </Svg>

          {/* Soft Bokeh & Twinkling Warm Stars */}
          <Animated.View style={[StyleSheet.absoluteFill, starStyle]}>
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="xMidYMid slice"
            >
              {BOKEH_DOTS.map((b, idx) => (
                <Circle
                  key={`c-bokeh-${idx}`}
                  cx={b.cx}
                  cy={b.cy}
                  r={b.r}
                  fill={b.fill}
                  opacity={b.opacity}
                />
              ))}
              {TWILIGHT_STARS.map((s, idx) => (
                <Circle key={`c-star-${idx}`} cx={s.cx} cy={s.cy} r={s.r} fill="#fef3c7" />
              ))}
            </Svg>
          </Animated.View>

          {/* Peeking Orange Cat from Bottom Edge */}
          <Animated.View style={[styles.catBox, catStyle]}>
            <OrangeCatSvg size={CAT_WIDTH} mode={catMode} blinking={blinking} />
          </Animated.View>

          {/* Fluffy Slapping Paw Centered on Main Heart Toe Bean */}
          <Animated.View style={[styles.pawBox, pawStageStyle]}>
            <CatPawSvg size={PAW_SIZE} />
          </Animated.View>

          {/* Twin Glass Ripple Rings */}
          <Animated.View style={[styles.centerFxBox, ripple1Style]}>
            <Svg width={290} height={290} viewBox="-145 -145 290 290">
              <Circle cx={0} cy={0} r={95} fill="none" stroke="#fbcfe8" strokeWidth={4} />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.centerFxBox, ripple2Style]}>
            <Svg width={290} height={290} viewBox="-145 -145 290 290">
              <Circle cx={0} cy={0} r={95} fill="none" stroke="#fde68a" strokeWidth={2.5} />
            </Svg>
          </Animated.View>

          {/* Comic Action Lines & Pastel Stars */}
          <Animated.View style={[styles.centerFxBox, burstStyle]}>
            <Svg width={290} height={290} viewBox="-145 -145 290 290">
              <Line x1={0} y1={-112} x2={0} y2={-142} stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" />
              <Line x1={80} y1={-80} x2={102} y2={-102} stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" />
              <Line x1={112} y1={0} x2={142} y2={0} stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" />
              <Line x1={80} y1={80} x2={102} y2={102} stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" />
              <Line x1={0} y1={112} x2={0} y2={142} stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" />
              <Line x1={-80} y1={80} x2={-102} y2={102} stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" />
              <Line x1={-112} y1={0} x2={-142} y2={0} stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" />
              <Line x1={-80} y1={-80} x2={-102} y2={-102} stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" />
              {BURST_STARS.map((st, idx) => (
                <Circle key={`bs-${idx}`} cx={st.cx} cy={st.cy} r={st.r} fill="#f9a8d4" />
              ))}
            </Svg>
          </Animated.View>

          {/* Retracting Sparkle Trail */}
          <Animated.View style={[styles.trailBox, trailStyle]}>
            <Svg width={140} height={140} viewBox="-70 -70 140 140">
              <Circle cx={-48} cy={-26} r={4} fill="#fef08a" />
              <Circle cx={52} cy={-18} r={3.5} fill="#fef08a" />
              <Circle cx={-22} cy={42} r={4.5} fill="#fef08a" />
              <Circle cx={34} cy={54} r={3.8} fill="#fef08a" />
              <Circle cx={0} cy={-58} r={3.2} fill="#fef08a" />
            </Svg>
          </Animated.View>

          {/* Soft Cream-Pink Radial Boop Flash */}
          <Animated.View style={[styles.flashBox, flashStyle]}>
            <Svg width={420} height={420} viewBox="0 0 420 420">
              <Defs>
                <RadialGradient id="catBoopFlashGrad" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#fffbeb" stopOpacity="0.96" />
                  <Stop offset="38%" stopColor="#fce7f3" stopOpacity="0.82" />
                  <Stop offset="74%" stopColor="#fbcfe8" stopOpacity="0.32" />
                  <Stop offset="100%" stopColor="#f472b6" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx={210} cy={210} r={210} fill="url(#catBoopFlashGrad)" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  catBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: CAT_WIDTH,
    height: CAT_HEIGHT,
    marginLeft: -CAT_WIDTH / 2,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  pawBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: PAW_SIZE,
    height: PAW_HEIGHT,
    marginLeft: -PAW_SIZE / 2,
    marginTop: -PAW_ORIGIN_TOP,
  },
  centerFxBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 290,
    height: 290,
    marginLeft: -145,
    marginTop: -145,
  },
  trailBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 140,
    height: 140,
    marginLeft: -70,
    marginTop: -70,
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
