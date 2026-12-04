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

import { AstronautSvg } from '@/components/feedback/AstronautSvg';

interface CalendarAstronautOverlayProps {
  playing: boolean;
  onFinish: () => void;
}

const COSMIC_STARS = [
  { cx: 34, cy: 52, r: 1.5 },
  { cx: 114, cy: 36, r: 1.1 },
  { cx: 194, cy: 68, r: 1.4 },
  { cx: 324, cy: 44, r: 1.6 },
  { cx: 56, cy: 148, r: 1.2 },
  { cx: 328, cy: 212, r: 1.2 },
  { cx: 28, cy: 264, r: 1.1 },
  { cx: 84, cy: 442, r: 1.3 },
  { cx: 316, cy: 488, r: 1.5 },
  { cx: 242, cy: 598, r: 1.4 },
  { cx: 46, cy: 586, r: 1.1 },
];

const STARDUST_RING_DOTS = [
  { cx: 0, cy: -96, fill: '#ffffff' },
  { cx: 68, cy: -68, fill: '#fde68a' },
  { cx: 96, cy: 0, fill: '#38bdf8' },
  { cx: 68, cy: 68, fill: '#ffffff' },
  { cx: 0, cy: 96, fill: '#fde68a' },
  { cx: -68, cy: 68, fill: '#38bdf8' },
  { cx: -96, cy: 0, fill: '#ffffff' },
  { cx: -68, cy: -68, fill: '#fde68a' },
];

const ASTRO_WIDTH = 116;
const ASTRO_HEIGHT = Math.round(ASTRO_WIDTH * (320 / 128));

/**
 * Full-screen transparent vignette overlay playing the 4-phase Zero-G Astronaut
 * floating and dramatic Visor Zoom transition over the Calendar UI.
 */
export function CalendarAstronautOverlay({
  playing,
  onFinish,
}: CalendarAstronautOverlayProps) {
  if (!playing) return null;
  return <CalendarAstronautOverlayContent onFinish={onFinish} />;
}

function CalendarAstronautOverlayContent({ onFinish }: { onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const [waveRight, setWaveRight] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishingRef = useRef(false);

  const overlayOpacity = useSharedValue(0);
  const posX = useSharedValue(width * 0.22);
  const posY = useSharedValue(height * 0.28);
  const astroScale = useSharedValue(0.5);
  const astroOpacity = useSharedValue(0);
  const bobLift = useSharedValue(0);
  const tiltDeg = useSharedValue(-10);
  const twinkle = useSharedValue(0);
  const shootX = useSharedValue(0);
  const shootY = useSharedValue(0);
  const shootOpacity = useSharedValue(0);
  const warpOpacity = useSharedValue(0);
  const warpScale = useSharedValue(0.35);
  const ringOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.3);
  const flashOpacity = useSharedValue(0);
  const flashScale = useSharedValue(0.45);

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
      astroScale.set(0.85);
      astroOpacity.set(withTiming(1, { duration: 350 }));
      tiltDeg.set(0);

      const tWave = setTimeout(() => setWaveRight(true), 700);
      const tEnd = setTimeout(() => finishAndFadeOut(380), 2200);
      timersRef.current.push(tWave, tEnd);
      return () => clearAllTimers();
    }

    // Gentle Zero-G float bobbing
    bobLift.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    // Shooting star streak at ~1.1s
    shootX.set(0);
    shootY.set(0);
    shootOpacity.set(
      withDelay(
        1100,
        withSequence(
          withTiming(0.95, { duration: 180 }),
          withTiming(0, { duration: 680, easing: Easing.out(Easing.quad) })
        )
      )
    );
    shootX.set(withDelay(1100, withTiming(-180, { duration: 860, easing: Easing.out(Easing.quad) })));
    shootY.set(withDelay(1100, withTiming(130, { duration: 860, easing: Easing.out(Easing.quad) })));

    // Phase 1-4 Position: Curve across screen -> Lock dead-center at (0.5w, 0.5h) before zoom
    posX.set(width * 0.22);
    posY.set(height * 0.28);

    posX.set(
      withSequence(
        withTiming(width * 0.66, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(width * 0.36, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(width * 0.5, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(width * 0.5, { duration: 4200 })
      )
    );

    posY.set(
      withSequence(
        withTiming(height * 0.33, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.54, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(height * 0.5, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(height * 0.5, { duration: 4200 })
      )
    );

    // Tilt settles smoothly to 0deg prior to visor zoom
    tiltDeg.set(-10);
    tiltDeg.set(
      withSequence(
        withTiming(9, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(-7, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(2, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 600, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 3600 })
      )
    );

    // Scale: Zero-G distance -> approach -> dramatic Visor Zoom (10.2x)
    astroScale.set(0.48);
    astroScale.set(
      withSequence(
        withTiming(0.58, { duration: 500, easing: Easing.out(Easing.quad) }),
        withTiming(0.68, { duration: 2700, easing: Easing.inOut(Easing.sin) }),
        withTiming(1.18, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
        withTiming(5.6, { duration: 900, easing: Easing.in(Easing.cubic) }),
        withTiming(10.2, { duration: 700, easing: Easing.inOut(Easing.cubic) }),
        withTiming(11.8, { duration: 650, easing: Easing.out(Easing.quad) })
      )
    );

    astroOpacity.set(0);
    astroOpacity.set(
      withSequence(
        withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 6180 }),
        withTiming(0, { duration: 650, easing: Easing.out(Easing.quad) })
      )
    );

    // Warp streaks burst from (0.5w, 0.5h) during Visor Zoom (5.0s -> 6.8s)
    warpOpacity.set(
      withDelay(
        5000,
        withSequence(
          withTiming(0.92, { duration: 600, easing: Easing.out(Easing.quad) }),
          withTiming(0.96, { duration: 700 }),
          withTiming(0, { duration: 550, easing: Easing.out(Easing.quad) })
        )
      )
    );
    warpScale.set(
      withDelay(
        5000,
        withSequence(
          withTiming(0.85, { duration: 600, easing: Easing.out(Easing.quad) }),
          withTiming(1.75, { duration: 700, easing: Easing.inOut(Easing.quad) }),
          withTiming(2.3, { duration: 550, easing: Easing.out(Easing.quad) })
        )
      )
    );

    // Cosmic Cyan-Gold-White Flash (6.2s -> 7.6s)
    flashOpacity.set(
      withDelay(
        6150,
        withSequence(
          withTiming(0.92, { duration: 420, easing: Easing.out(Easing.quad) }),
          withTiming(0.96, { duration: 360 }),
          withTiming(0, { duration: 720, easing: Easing.out(Easing.quad) })
        )
      )
    );
    flashScale.set(
      withDelay(
        6150,
        withSequence(
          withTiming(1.18, { duration: 420, easing: Easing.out(Easing.quad) }),
          withTiming(1.42, { duration: 360 }),
          withTiming(1.65, { duration: 720, easing: Easing.out(Easing.quad) })
        )
      )
    );

    // Stardust rings expanding outward (6.5s -> 7.8s)
    ringOpacity.set(
      withDelay(
        6500,
        withSequence(
          withTiming(0.92, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 920, easing: Easing.out(Easing.quad) })
        )
      )
    );
    ringScale.set(
      withDelay(
        6500,
        withSequence(
          withTiming(0.85, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(2.05, { duration: 920, easing: Easing.out(Easing.quad) })
        )
      )
    );

    // Wave right hand playfully in Phase 1
    const tW1 = setTimeout(() => setWaveRight(true), 950);
    const tW2 = setTimeout(() => setWaveRight(false), 1650);
    const tW3 = setTimeout(() => setWaveRight(true), 2250);
    const tW4 = setTimeout(() => setWaveRight(false), 3100);
    const tFadeOut = setTimeout(() => finishAndFadeOut(460), 7750);

    timersRef.current.push(tW1, tW2, tW3, tW4, tFadeOut);

    return () => {
      clearAllTimers();
      cancelAnimation(overlayOpacity);
      cancelAnimation(posX);
      cancelAnimation(posY);
      cancelAnimation(astroScale);
      cancelAnimation(astroOpacity);
      cancelAnimation(bobLift);
      cancelAnimation(tiltDeg);
      cancelAnimation(twinkle);
      cancelAnimation(shootX);
      cancelAnimation(shootY);
      cancelAnimation(shootOpacity);
      cancelAnimation(warpOpacity);
      cancelAnimation(warpScale);
      cancelAnimation(ringOpacity);
      cancelAnimation(ringScale);
      cancelAnimation(flashOpacity);
      cancelAnimation(flashScale);
    };
  }, [
    astroOpacity,
    astroScale,
    bobLift,
    clearAllTimers,
    finishAndFadeOut,
    flashOpacity,
    flashScale,
    height,
    overlayOpacity,
    posX,
    posY,
    reduceMotion,
    ringOpacity,
    ringScale,
    shootOpacity,
    shootX,
    shootY,
    tiltDeg,
    twinkle,
    warpOpacity,
    warpScale,
    width,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const starStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + twinkle.value * 0.6,
  }));

  const shootStyle = useAnimatedStyle(() => ({
    opacity: shootOpacity.value,
    transform: [{ translateX: shootX.value }, { translateY: shootY.value }],
  }));

  const astroStageStyle = useAnimatedStyle(() => ({
    opacity: astroOpacity.value,
    transform: [
      { translateX: posX.value },
      { translateY: posY.value },
      { scale: astroScale.value },
    ],
  }));

  const astroBobStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: (bobLift.value - 0.5) * 9 },
      { rotate: `${tiltDeg.value}deg` },
    ],
  }));

  const warpStyle = useAnimatedStyle(() => ({
    opacity: warpOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: warpScale.value },
    ],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: ringScale.value },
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
        accessibilityLabel="Tutup animasi Astronot Melayang"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[StyleSheet.absoluteFill, overlayStyle]} pointerEvents="none">
          {/* Vignette-only transparent deep space veil */}
          <Svg
            width={width}
            height={height}
            viewBox="0 0 360 640"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <RadialGradient id="astroVignette" cx="50%" cy="50%" r="72%">
                <Stop offset="0%" stopColor="#09102c" stopOpacity="0.05" />
                <Stop offset="48%" stopColor="#141842" stopOpacity="0.34" />
                <Stop offset="82%" stopColor="#070a1d" stopOpacity="0.72" />
                <Stop offset="100%" stopColor="#030512" stopOpacity="0.88" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="360" height="640" fill="url(#astroVignette)" />
          </Svg>

          {/* Twinkling Stars */}
          <Animated.View style={[StyleSheet.absoluteFill, starStyle]}>
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="xMidYMid slice"
            >
              {COSMIC_STARS.map((s, idx) => (
                <Circle key={`a-star-${idx}`} cx={s.cx} cy={s.cy} r={s.r} fill="#f8fafc" />
              ))}
            </Svg>
          </Animated.View>

          {/* Diagonal Shooting Star */}
          <Animated.View style={[StyleSheet.absoluteFill, shootStyle]}>
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="xMidYMid slice"
            >
              <Line
                x1={330}
                y1={68}
                x2={375}
                y2={36}
                stroke="#e0f2fe"
                strokeWidth={2}
                strokeLinecap="round"
                opacity={0.85}
              />
              <Circle cx={330} cy={68} r={2.4} fill="#ffffff" />
            </Svg>
          </Animated.View>

          {/* Zero-G Floating & Visor-Zooming Astronaut */}
          <Animated.View style={[styles.astroBox, astroStageStyle]}>
            <Animated.View style={astroBobStyle}>
              <AstronautSvg size={ASTRO_WIDTH} waveRight={waveRight} centeredPivot showThruster />
            </Animated.View>
          </Animated.View>

          {/* Warp Speed Streaks During Visor Zoom */}
          <Animated.View style={[styles.centerEffectsBox, warpStyle]}>
            <Svg width={320} height={320} viewBox="-160 -160 320 320">
              <Line x1={0} y1={-64} x2={0} y2={-155} stroke="#bae6fd" strokeWidth={2.5} strokeLinecap="round" />
              <Line x1={46} y1={-46} x2={112} y2={-112} stroke="#bae6fd" strokeWidth={2.5} strokeLinecap="round" />
              <Line x1={64} y1={0} x2={155} y2={0} stroke="#bae6fd" strokeWidth={2.5} strokeLinecap="round" />
              <Line x1={46} y1={46} x2={112} y2={112} stroke="#bae6fd" strokeWidth={2.5} strokeLinecap="round" />
              <Line x1={0} y1={64} x2={0} y2={155} stroke="#bae6fd" strokeWidth={2.5} strokeLinecap="round" />
              <Line x1={-46} y1={46} x2={-112} y2={112} stroke="#bae6fd" strokeWidth={2.5} strokeLinecap="round" />
              <Line x1={-64} y1={0} x2={-155} y2={0} stroke="#bae6fd" strokeWidth={2.5} strokeLinecap="round" />
              <Line x1={-46} y1={-46} x2={-112} y2={-112} stroke="#bae6fd" strokeWidth={2.5} strokeLinecap="round" />

              <Line x1={25} y1={-60} x2={62} y2={-148} stroke="#fde68a" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
              <Line x1={60} y1={-25} x2={148} y2={-62} stroke="#fde68a" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
              <Line x1={60} y1={25} x2={148} y2={62} stroke="#fde68a" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
              <Line x1={25} y1={60} x2={62} y2={148} stroke="#fde68a" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
              <Line x1={-25} y1={60} x2={-62} y2={148} stroke="#fde68a" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
              <Line x1={-60} y1={25} x2={-148} y2={62} stroke="#fde68a" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
              <Line x1={-60} y1={-25} x2={-148} y2={-62} stroke="#fde68a" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
              <Line x1={-25} y1={-60} x2={-62} y2={-148} stroke="#fde68a" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
            </Svg>
          </Animated.View>

          {/* Expanding Stardust Rings */}
          <Animated.View style={[styles.centerEffectsBox, ringStyle]}>
            <Svg width={320} height={320} viewBox="-160 -160 320 320">
              <Circle cx={0} cy={0} r={88} fill="none" stroke="#38bdf8" strokeWidth={3} opacity={0.72} />
              <Circle cx={0} cy={0} r={118} fill="none" stroke="#fde68a" strokeWidth={2} opacity={0.55} />
              {STARDUST_RING_DOTS.map((d, idx) => (
                <Circle key={`sd-${idx}`} cx={d.cx} cy={d.cy} r={4.8} fill={d.fill} />
              ))}
            </Svg>
          </Animated.View>

          {/* Cosmic Radial Transition Flash */}
          <Animated.View style={[styles.flashBox, flashStyle]}>
            <Svg width={460} height={460} viewBox="0 0 460 460">
              <Defs>
                <RadialGradient id="cosmicFlashGrad" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
                  <Stop offset="30%" stopColor="#fef08a" stopOpacity="0.9" />
                  <Stop offset="62%" stopColor="#38bdf8" stopOpacity="0.7" />
                  <Stop offset="88%" stopColor="#6366f1" stopOpacity="0.3" />
                  <Stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx={230} cy={230} r={230} fill="url(#cosmicFlashGrad)" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  astroBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: ASTRO_WIDTH,
    height: ASTRO_HEIGHT,
    marginLeft: -ASTRO_WIDTH / 2,
    marginTop: -ASTRO_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerEffectsBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 320,
    height: 320,
    marginLeft: -160,
    marginTop: -160,
  },
  flashBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 460,
    height: 460,
    marginLeft: -230,
    marginTop: -230,
  },
});
