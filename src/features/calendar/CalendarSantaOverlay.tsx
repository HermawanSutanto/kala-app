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

import { SantaGiftBoxSvg, SantaSleighSvg } from '@/components/feedback/SantaSleighSvg';

interface CalendarSantaOverlayProps {
  playing: boolean;
  onFinish: () => void;
}

const WINTER_STARS = [
  { d: 'M 42 78 L 44 84 L 50 86 L 44 88 L 42 94 L 40 88 L 34 86 L 40 84 Z', fill: '#fef9c3' },
  { d: 'M 314 102 L 316 108 L 322 110 L 316 112 L 314 118 L 312 112 L 306 110 L 312 108 Z', fill: '#fde68a' },
  { d: 'M 54 485 L 56 490 L 61 492 L 56 494 L 54 499 L 52 494 L 47 492 L 52 490 Z', fill: '#fef9c3' },
  { d: 'M 300 540 L 302 545 L 307 547 L 302 549 L 300 554 L 298 549 L 293 547 L 298 545 Z', fill: '#bae6fd' },
];

const SNOWFLAKES = [
  { cx: 34, cy: 52, r: 1.8 },
  { cx: 118, cy: 120, r: 1.4 },
  { cx: 204, cy: 75, r: 2.0 },
  { cx: 296, cy: 160, r: 1.5 },
  { cx: 62, cy: 240, r: 1.6 },
  { cx: 164, cy: 310, r: 2.1 },
  { cx: 256, cy: 270, r: 1.4 },
  { cx: 334, cy: 380, r: 1.8 },
  { cx: 88, cy: 450, r: 1.9 },
  { cx: 212, cy: 510, r: 1.5 },
  { cx: 44, cy: 340, r: 1.5 },
  { cx: 278, cy: 460, r: 1.6 },
];

const MAGIC_SPARKS = [
  { cx: 0, cy: -86, r: 5.0, fill: '#fde047', opacity: 1 },
  { cx: 62, cy: -62, r: 5.6, fill: '#ffffff', opacity: 1 },
  { cx: 86, cy: 0, r: 4.8, fill: '#fbbf24', opacity: 1 },
  { cx: 62, cy: 62, r: 5.6, fill: '#ffffff', opacity: 1 },
  { cx: 0, cy: 86, r: 5.0, fill: '#fde047', opacity: 1 },
  { cx: -62, cy: 62, r: 5.6, fill: '#ffffff', opacity: 1 },
  { cx: -86, cy: 0, r: 4.8, fill: '#fbbf24', opacity: 1 },
  { cx: -62, cy: -62, r: 5.6, fill: '#ffffff', opacity: 1 },
  { cx: 32, cy: -38, r: 3.4, fill: '#fef08a', opacity: 0.88 },
  { cx: -32, cy: -38, r: 3.4, fill: '#fef08a', opacity: 0.88 },
  { cx: 34, cy: 34, r: 3.5, fill: '#bae6fd', opacity: 0.88 },
  { cx: -34, cy: 34, r: 3.5, fill: '#bae6fd', opacity: 0.88 },
];

const SLEIGH_WIDTH = 228;
const SLEIGH_HEIGHT = 84;
const GIFT_SIZE = 120;

/**
 * Full-screen transparent vignette overlay playing Santa's 4-pass winter flight
 * (with off-screen direction flips only) and Christmas gift box toss + zoom over the Calendar UI.
 */
export function CalendarSantaOverlay({ playing, onFinish }: CalendarSantaOverlayProps) {
  if (!playing) return null;
  return <CalendarSantaOverlayContent onFinish={onFinish} />;
}

function CalendarSantaOverlayContent({ onFinish }: { onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const [armToss, setArmToss] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishingRef = useRef(false);

  const overlayOpacity = useSharedValue(0);
  const twinkle = useSharedValue(0);
  const snowDrift = useSharedValue(0);

  // Santa sleigh transforms
  const santaX = useSharedValue(-120);
  const santaY = useSharedValue(height * 0.21);
  const santaScale = useSharedValue(0.42);
  const santaFlipX = useSharedValue(1);
  const santaOpacity = useSharedValue(1);
  const santaBob = useSharedValue(0);

  // Tossed Gift Box transforms
  const giftX = useSharedValue(width * 0.58);
  const giftY = useSharedValue(height * 0.46);
  const giftScale = useSharedValue(0.2);
  const giftRotate = useSharedValue(-18);
  const giftOpacity = useSharedValue(0);

  // Finale gold flash & symmetric sparkle burst
  const goldFlashOpacity = useSharedValue(0);
  const goldFlashScale = useSharedValue(0.55);
  const magicOpacity = useSharedValue(0);
  const magicScale = useSharedValue(0.4);
  const magicRotate = useSharedValue(0);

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
      santaX.set(width * 0.5);
      santaY.set(height * 0.34);
      santaScale.set(0.9);
      santaFlipX.set(1);
      santaOpacity.set(withTiming(1, { duration: 350 }));

      giftX.set(width * 0.5);
      giftY.set(height * 0.56);
      giftScale.set(1.3);
      giftRotate.set(0);
      giftOpacity.set(withDelay(450, withTiming(1, { duration: 380 })));

      const tEnd = setTimeout(() => finishAndFadeOut(380), 2300);
      timersRef.current.push(tEnd);
      return () => clearAllTimers();
    }

    // Gentle snow fall & vertical sleigh bob
    snowDrift.set(0);
    snowDrift.set(
      withRepeat(withTiming(1, { duration: 4800, easing: Easing.linear }), -1, false)
    );

    santaBob.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 850, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 850, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    // 4-Pass Choreography: flip direction ONLY while opacity === 0 off-screen
    santaX.set(-120);
    santaY.set(height * 0.21);
    santaScale.set(0.42);
    santaFlipX.set(1);
    santaOpacity.set(1);

    santaX.set(
      withSequence(
        withTiming(width + 130, { duration: 2000, easing: Easing.linear }),
        withTiming(width + 180, { duration: 100 }),
        withTiming(-180, { duration: 1900, easing: Easing.linear }),
        withTiming(-230, { duration: 100 }),
        withTiming(width + 230, { duration: 1600, easing: Easing.linear }),
        withTiming(width + 280, { duration: 100 }),
        withTiming(-280, { duration: 3100, easing: Easing.linear })
      )
    );

    santaY.set(
      withSequence(
        withTiming(height * 0.18, { duration: 2000, easing: Easing.linear }),
        withTiming(height * 0.33, { duration: 100 }),
        withTiming(height * 0.3, { duration: 1900, easing: Easing.linear }),
        withTiming(height * 0.44, { duration: 100 }),
        withTiming(height * 0.4, { duration: 1600, easing: Easing.linear }),
        withTiming(height * 0.49, { duration: 100 }),
        withTiming(height * 0.45, { duration: 3100, easing: Easing.linear })
      )
    );

    santaScale.set(
      withSequence(
        withTiming(0.42, { duration: 2000 }),
        withTiming(0.72, { duration: 100 }),
        withTiming(0.72, { duration: 1900 }),
        withTiming(1.22, { duration: 100 }),
        withTiming(1.22, { duration: 1600 }),
        withTiming(1.55, { duration: 100 }),
        withTiming(1.55, { duration: 3100 })
      )
    );

    santaFlipX.set(
      withSequence(
        withTiming(1, { duration: 2050 }),
        withTiming(-1, { duration: 1 }),
        withTiming(-1, { duration: 1999 }),
        withTiming(1, { duration: 1 }),
        withTiming(1, { duration: 1699 }),
        withTiming(-1, { duration: 1 })
      )
    );

    santaOpacity.set(
      withSequence(
        withTiming(1, { duration: 1980 }),
        withTiming(0, { duration: 40 }),
        withTiming(0, { duration: 60 }),
        withTiming(1, { duration: 40 }),
        withTiming(1, { duration: 1860 }),
        withTiming(0, { duration: 40 }),
        withTiming(0, { duration: 60 }),
        withTiming(1, { duration: 40 }),
        withTiming(1, { duration: 1560 }),
        withTiming(0, { duration: 40 }),
        withTiming(0, { duration: 60 }),
        withTiming(1, { duration: 40 }),
        withTiming(1, { duration: 3040 }),
        withTiming(0, { duration: 80 })
      )
    );

    // Big Gift Box tossed at ~6.85s -> arcs up -> zooms to center (0.5w, 0.5h) -> dissolves
    giftX.set(width * 0.58);
    giftY.set(height * 0.46);
    giftScale.set(0.2);
    giftRotate.set(-18);
    giftOpacity.set(0);

    giftX.set(
      withDelay(
        6850,
        withSequence(
          withTiming(width * 0.54, { duration: 380, easing: Easing.out(Easing.quad) }),
          withTiming(width * 0.5, { duration: 650, easing: Easing.out(Easing.cubic) })
        )
      )
    );

    giftY.set(
      withDelay(
        6850,
        withSequence(
          withTiming(height * 0.33, { duration: 380, easing: Easing.out(Easing.quad) }),
          withTiming(height * 0.5, { duration: 650, easing: Easing.inOut(Easing.cubic) })
        )
      )
    );

    giftScale.set(
      withDelay(
        6850,
        withSequence(
          withTiming(0.95, { duration: 380, easing: Easing.out(Easing.quad) }),
          withTiming(2.55, { duration: 650, easing: Easing.out(Easing.cubic) }),
          withTiming(2.9, { duration: 420, easing: Easing.out(Easing.quad) }),
          withTiming(2.98, { duration: 350 }),
          withTiming(3.45, { duration: 550, easing: Easing.out(Easing.quad) })
        )
      )
    );

    giftRotate.set(
      withDelay(
        6850,
        withSequence(
          withTiming(10, { duration: 380, easing: Easing.out(Easing.quad) }),
          withTiming(-4, { duration: 650, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 420, easing: Easing.out(Easing.quad) })
        )
      )
    );

    giftOpacity.set(
      withDelay(
        6850,
        withSequence(
          withTiming(1, { duration: 120 }),
          withTiming(1, { duration: 1680 }),
          withTiming(0, { duration: 550, easing: Easing.out(Easing.quad) })
        )
      )
    );

    // Golden Flash & 12-dot Magic Sparkle Burst when Gift Box dissolves (~8.65s)
    goldFlashOpacity.set(
      withDelay(
        8650,
        withSequence(
          withTiming(0.72, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(0.2, { duration: 300, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 360, easing: Easing.out(Easing.quad) })
        )
      )
    );
    goldFlashScale.set(
      withDelay(
        8650,
        withSequence(
          withTiming(1.06, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(1.24, { duration: 300, easing: Easing.out(Easing.quad) }),
          withTiming(1.36, { duration: 360, easing: Easing.out(Easing.quad) })
        )
      )
    );

    magicOpacity.set(
      withDelay(
        8700,
        withSequence(
          withTiming(0.96, { duration: 240, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 660, easing: Easing.out(Easing.quad) })
        )
      )
    );
    magicScale.set(
      withDelay(
        8700,
        withSequence(
          withTiming(0.96, { duration: 240, easing: Easing.out(Easing.quad) }),
          withTiming(2.0, { duration: 660, easing: Easing.out(Easing.quad) })
        )
      )
    );
    magicRotate.set(
      withDelay(
        8700,
        withSequence(
          withTiming(14, { duration: 240, easing: Easing.out(Easing.quad) }),
          withTiming(32, { duration: 660, easing: Easing.out(Easing.quad) })
        )
      )
    );

    const tArmOn = setTimeout(() => setArmToss(true), 6750);
    const tArmOff = setTimeout(() => setArmToss(false), 7450);
    const tFadeOut = setTimeout(() => finishAndFadeOut(460), 9350);
    timersRef.current.push(tArmOn, tArmOff, tFadeOut);

    return () => {
      clearAllTimers();
      cancelAnimation(overlayOpacity);
      cancelAnimation(twinkle);
      cancelAnimation(snowDrift);
      cancelAnimation(santaX);
      cancelAnimation(santaY);
      cancelAnimation(santaScale);
      cancelAnimation(santaFlipX);
      cancelAnimation(santaOpacity);
      cancelAnimation(santaBob);
      cancelAnimation(giftX);
      cancelAnimation(giftY);
      cancelAnimation(giftScale);
      cancelAnimation(giftRotate);
      cancelAnimation(giftOpacity);
      cancelAnimation(goldFlashOpacity);
      cancelAnimation(goldFlashScale);
      cancelAnimation(magicOpacity);
      cancelAnimation(magicScale);
      cancelAnimation(magicRotate);
    };
  }, [
    clearAllTimers,
    finishAndFadeOut,
    giftOpacity,
    giftRotate,
    giftScale,
    giftX,
    giftY,
    goldFlashOpacity,
    goldFlashScale,
    height,
    magicOpacity,
    magicRotate,
    magicScale,
    overlayOpacity,
    reduceMotion,
    santaBob,
    santaFlipX,
    santaOpacity,
    santaScale,
    santaX,
    santaY,
    snowDrift,
    twinkle,
    width,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const starLayerStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + twinkle.value * 0.6,
  }));

  const snowLayerStyle = useAnimatedStyle(() => ({
    opacity: 0.62,
    transform: [
      { translateX: -snowDrift.value * 16 },
      { translateY: snowDrift.value * 28 },
    ],
  }));

  const santaStageStyle = useAnimatedStyle(() => ({
    opacity: santaOpacity.value,
    transform: [
      { translateX: santaX.value },
      { translateY: santaY.value },
      { scaleX: santaFlipX.value },
      { scale: santaScale.value },
    ],
  }));

  const santaBobStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: (santaBob.value - 0.5) * 9 },
      { rotate: `${(santaBob.value - 0.5) * 3}deg` },
    ],
  }));

  const giftStageStyle = useAnimatedStyle(() => ({
    opacity: giftOpacity.value,
    transform: [
      { translateX: giftX.value },
      { translateY: giftY.value },
      { scale: giftScale.value },
      { rotate: `${giftRotate.value}deg` },
    ],
  }));

  const magicBurstStyle = useAnimatedStyle(() => ({
    opacity: magicOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: magicScale.value },
      { rotate: `${magicRotate.value}deg` },
    ],
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: goldFlashOpacity.value,
    transform: [
      { translateX: width * 0.5 },
      { translateY: height * 0.5 },
      { scale: goldFlashScale.value },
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
        accessibilityLabel="Tutup animasi Kereta Santa"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[StyleSheet.absoluteFill, overlayStyle]} pointerEvents="none">
          {/* Vignette-only winter night veil so Calendar UI stays visible underneath */}
          <Svg
            width={width}
            height={height}
            viewBox="0 0 360 640"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <RadialGradient id="santaVignette" cx="50%" cy="48%" r="72%">
                <Stop offset="0%" stopColor="#0a122e" stopOpacity="0.05" />
                <Stop offset="48%" stopColor="#0e1c42" stopOpacity="0.30" />
                <Stop offset="82%" stopColor="#091332" stopOpacity="0.70" />
                <Stop offset="100%" stopColor="#050a1e" stopOpacity="0.86" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="360" height="640" fill="url(#santaVignette)" />
          </Svg>

          {/* Twinkling Gold Stars & Gentle Falling Snow */}
          <Animated.View style={[StyleSheet.absoluteFill, starLayerStyle]}>
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="xMidYMid slice"
            >
              {WINTER_STARS.map((s, idx) => (
                <Path key={`s-star-${idx}`} d={s.d} fill={s.fill} />
              ))}
            </Svg>
          </Animated.View>

          <Animated.View style={[StyleSheet.absoluteFill, snowLayerStyle]}>
            <Svg
              width={width}
              height={height}
              viewBox="0 0 360 640"
              preserveAspectRatio="xMidYMid slice"
            >
              {SNOWFLAKES.map((fl, idx) => (
                <Circle
                  key={`snow-${idx}`}
                  cx={fl.cx}
                  cy={fl.cy}
                  r={fl.r}
                  fill="#ffffff"
                  opacity={0.78}
                />
              ))}
            </Svg>
          </Animated.View>

          {/* Flying Santa Sleigh */}
          <Animated.View style={[styles.sleighBox, santaStageStyle]}>
            <Animated.View style={santaBobStyle}>
              <SantaSleighSvg width={SLEIGH_WIDTH} height={SLEIGH_HEIGHT} armToss={armToss} />
            </Animated.View>
          </Animated.View>

          {/* Thrown & Zooming Big Gift Box */}
          <Animated.View style={[styles.giftBox, giftStageStyle]}>
            <SantaGiftBoxSvg size={GIFT_SIZE} />
          </Animated.View>

          {/* Symmetric Golden Sparkle Dissolve Burst */}
          <Animated.View style={[styles.burstBox, magicBurstStyle]}>
            <Svg width={210} height={210} viewBox="-105 -105 210 210">
              {MAGIC_SPARKS.map((sp, idx) => (
                <Circle
                  key={`m-spark-${idx}`}
                  cx={sp.cx}
                  cy={sp.cy}
                  r={sp.r}
                  fill={sp.fill}
                  opacity={sp.opacity}
                />
              ))}
            </Svg>
          </Animated.View>

          {/* Radial Gold-White Flash at Finale */}
          <Animated.View style={[styles.flashBox, flashStyle]}>
            <Svg width={420} height={420} viewBox="0 0 420 420">
              <Defs>
                <RadialGradient id="santaGoldFlashGrad" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <Stop offset="32%" stopColor="#fef08a" stopOpacity="0.78" />
                  <Stop offset="72%" stopColor="#fbbf24" stopOpacity="0.24" />
                  <Stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx={210} cy={210} r={210} fill="url(#santaGoldFlashGrad)" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sleighBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SLEIGH_WIDTH,
    height: SLEIGH_HEIGHT,
    marginLeft: -SLEIGH_WIDTH / 2,
    marginTop: -SLEIGH_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: GIFT_SIZE,
    height: GIFT_SIZE,
    marginLeft: -GIFT_SIZE / 2,
    marginTop: -GIFT_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 210,
    height: 210,
    marginLeft: -105,
    marginTop: -105,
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
