import React, { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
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
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { getStreakTierInfo, type StreakTierId } from '@/utils/streak.utils';

interface StreakFlameProps {
  streakDays: number;
  size?: 'sm' | 'lg';
}

interface FirePalette {
  halo: [string, string];
  ink: string;
  rim: string;
  outer: string;
  mid: string;
  inner: string;
  core: string;
  coal: [string, string];
  cracks: [string, string, string];
  flakes: [string, string, string];
  sparks: [string, string, string];
}

const FIRE_PALETTES: Record<StreakTierId, FirePalette> = {
  dormant: {
    halo: ['#9ca3af', '#4b5563'],
    ink: '#374151',
    rim: '#9ca3af',
    outer: '#6b7280',
    mid: '#9ca3af',
    inner: '#d1d5db',
    core: '#f3f4f6',
    coal: ['#9ca3af', '#4b5563'],
    cracks: ['#6b7280', '#9ca3af', '#d1d5db'],
    flakes: ['#9ca3af', '#d1d5db', '#e5e7eb'],
    sparks: ['#d1d5db', '#9ca3af', '#f3f4f6'],
  },
  spark: {
    halo: ['#ff6a00', '#d91e00'],
    ink: '#3a0600',
    rim: '#ff9638',
    outer: '#e61c00',
    mid: '#ff6e00',
    inner: '#ffd824',
    core: '#fffbe0',
    coal: ['#ffc42e', '#ff4800'],
    cracks: ['#ff7a14', '#ff4d00', '#ffe14d'],
    flakes: ['#ff5500', '#ff7300', '#ffd01a'],
    sparks: ['#ffe066', '#ff9d2e', '#fff4b8'],
  },
  blazing: {
    halo: ['#ff6a00', '#d91e00'],
    ink: '#3a0600',
    rim: '#ff9638',
    outer: '#e61c00',
    mid: '#ff6e00',
    inner: '#ffd824',
    core: '#fffbe0',
    coal: ['#ffc42e', '#ff4800'],
    cracks: ['#ff7a14', '#ff4d00', '#ffe14d'],
    flakes: ['#ff5500', '#ff7300', '#ffd01a'],
    sparks: ['#ffe066', '#ff9d2e', '#fff4b8'],
  },
  plasma: {
    halo: ['#2bc4ff', '#0e52d9'],
    ink: '#05175c',
    rim: '#5cd6ff',
    outer: '#005ce6',
    mid: '#00b8ff',
    inner: '#8ef4ff',
    core: '#f2feff',
    coal: ['#7cecff', '#0077ff'],
    cracks: ['#2bc4ff', '#0077ff', '#c9f8ff'],
    flakes: ['#0088ff', '#00c4ff', '#9cf6ff'],
    sparks: ['#c9f8ff', '#45d0ff', '#ffffff'],
  },
  cosmic: {
    halo: ['#e04dff', '#8a14c7'],
    ink: '#330552',
    rim: '#eb75ff',
    outer: '#9b0ee0',
    mid: '#e642ff',
    inner: '#ffa6ff',
    core: '#fff0ff',
    coal: ['#f472ff', '#9b14e0'],
    cracks: ['#e04dff', '#9c14d6', '#fcd4ff'],
    flakes: ['#c81cff', '#eb57ff', '#ffb3ff'],
    sparks: ['#fcd4ff', '#e559ff', '#ffffff'],
  },
};

// S/C-Curve Flame Tongue Primitives (centered horizontally around x=230, base y=434)
const TONGUE_LG_L =
  'M230 434 C188 434, 174 394, 188 352 C198 320, 214 294, 212 246 C236 276, 260 310, 268 354 C276 394, 264 434, 230 434 Z';
const TONGUE_LG_R =
  'M230 434 C272 434, 286 394, 272 352 C262 320, 246 294, 248 246 C224 276, 200 310, 192 354 C184 394, 196 434, 230 434 Z';
const TONGUE_MD_L =
  'M230 430 C196 430, 186 396, 198 360 C206 334, 218 312, 216 274 C236 298, 254 328, 260 364 C266 398, 256 430, 230 430 Z';
const TONGUE_MD_R =
  'M230 430 C264 430, 274 396, 262 360 C254 334, 242 312, 244 274 C224 298, 206 328, 200 364 C194 398, 204 430, 230 430 Z';
const TONGUE_SM_L =
  'M230 426 C204 426, 196 398, 206 368 C212 346, 222 328, 220 296 C236 316, 248 342, 254 372 C258 400, 250 426, 230 426 Z';
const TONGUE_SM_R =
  'M230 426 C256 426, 264 398, 254 368 C248 346, 238 328, 240 296 C224 316, 212 342, 206 372 C202 400, 210 426, 230 426 Z';
const TONGUE_CORE =
  'M230 426 C208 426, 202 404, 210 380 C216 360, 224 344, 230 322 C236 344, 244 360, 250 380 C258 404, 252 426, 230 426 Z';

const BASE_CUP_OUTER =
  'M230 436 C174 436, 152 404, 162 362 C170 328, 198 308, 230 308 C262 308, 290 328, 298 362 C308 404, 286 436, 230 436 Z';
const BASE_CUP_MID =
  'M230 434 C186 434, 170 408, 178 374 C184 346, 206 330, 230 330 C254 330, 276 346, 282 374 C290 408, 274 434, 230 434 Z';
const BASE_CUP_INNER =
  'M230 432 C198 432, 188 412, 194 386 C200 364, 214 352, 230 352 C246 352, 260 364, 266 386 C272 412, 262 432, 230 432 Z';
const BASE_CUP_CORE =
  'M230 430 C210 430, 204 416, 208 398 C212 384, 220 374, 230 374 C240 374, 248 384, 252 398 C256 416, 250 430, 230 430 Z';

interface RisingWispConfig {
  xRatio: number;
  yRatio: number;
  swayPx: number;
  risePx: number;
  durationMs: number;
  delayMs: number;
  kind: 'droplet' | 'star' | 'spark';
  color: string;
  ink: string;
  sizePx: number;
}

function RisingWisp({ cfg }: { cfg: RisingWispConfig }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        cfg.delayMs,
        withRepeat(
          withTiming(1, { duration: cfg.durationMs, easing: Easing.out(Easing.quad) }),
          -1,
          false
        )
      )
    );
    return () => cancelAnimation(progress);
  }, [cfg.delayMs, cfg.durationMs, progress]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity = p < 0.16 ? p / 0.16 : p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1;
    const scale =
      p < 0.2 ? 0.55 + (p / 0.2) * 0.45 : Math.max(0.08, 1 - ((p - 0.2) / 0.8) * 0.92);
    const sway = Math.sin(p * Math.PI * 2) * cfg.swayPx;
    const rotDeg = cfg.kind === 'star' ? p * 180 : Math.sin(p * Math.PI * 2) * 10;

    return {
      opacity,
      transform: [
        { translateX: sway },
        { translateY: -p * cfg.risePx },
        { scale },
        { rotate: `${rotDeg}deg` },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wispAnchor,
        {
          left: `${cfg.xRatio * 100}%`,
          top: `${cfg.yRatio * 100}%`,
          width: cfg.sizePx,
          height: cfg.sizePx,
          marginLeft: -cfg.sizePx / 2,
          marginTop: -cfg.sizePx / 2,
        },
        animStyle,
      ]}
    >
      {cfg.kind === 'droplet' ? (
        <Svg width={cfg.sizePx} height={cfg.sizePx} viewBox="180 144 36 68">
          <Path
            d="M196 208 C186 205, 184 192, 190 180 C195 170, 196 160, 192 150 C203 160, 209 173, 208 188 C207 200, 202 209, 196 208 Z"
            fill={cfg.color}
            stroke={cfg.ink}
            strokeWidth={3.2}
            strokeLinejoin="round"
          />
        </Svg>
      ) : cfg.kind === 'star' ? (
        <Svg width={cfg.sizePx} height={cfg.sizePx} viewBox="180 324 26 26">
          <Path
            d="M193 326 L196 334 L204 337 L196 340 L193 348 L190 340 L182 337 L190 334 Z"
            fill={cfg.color}
          />
        </Svg>
      ) : (
        <View
          style={{
            width: cfg.sizePx,
            height: cfg.sizePx,
            borderRadius: cfg.sizePx / 2,
            backgroundColor: cfg.color,
          }}
        />
      )}
    </Animated.View>
  );
}

/**
 * Cartoon Blazing S/C-Curve Cel-Shaded Flame synced with Streak Tier progression
 * (native react-native-svg + react-native-reanimated port of Api Membara Kartun).
 */
export function StreakFlame({ streakDays, size = 'sm' }: StreakFlameProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduceMotion = useReducedMotion();
  const tier = getStreakTierInfo(streakDays);
  const palette = FIRE_PALETTES[tier.id];

  const waveA = useSharedValue(0);
  const waveB = useSharedValue(0);
  const innerWave = useSharedValue(0);
  const haloPulse = useSharedValue(0);

  const isLg = size === 'lg';
  const active = streakDays > 0 && !reduceMotion;

  useEffect(() => {
    if (!active) {
      cancelAnimation(waveA);
      cancelAnimation(waveB);
      cancelAnimation(innerWave);
      cancelAnimation(haloPulse);
      waveA.set(0);
      waveB.set(0);
      innerWave.set(0);
      haloPulse.set(0);
      return;
    }

    const tempoMult =
      tier.id === 'cosmic' ? 0.78 : tier.id === 'plasma' ? 0.86 : tier.id === 'blazing' ? 0.94 : 1.06;

    waveA.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: Math.round(580 * tempoMult), easing: Easing.inOut(Easing.sin) }),
          withTiming(-1, { duration: Math.round(620 * tempoMult), easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    waveB.set(
      withDelay(
        180,
        withRepeat(
          withSequence(
            withTiming(-1, { duration: Math.round(520 * tempoMult), easing: Easing.inOut(Easing.sin) }),
            withTiming(1, { duration: Math.round(540 * tempoMult), easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        )
      )
    );

    innerWave.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: Math.round(420 * tempoMult), easing: Easing.inOut(Easing.sin) }),
          withTiming(-1, { duration: Math.round(440 * tempoMult), easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    haloPulse.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1350, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 1350, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        true
      )
    );

    return () => {
      cancelAnimation(waveA);
      cancelAnimation(waveB);
      cancelAnimation(innerWave);
      cancelAnimation(haloPulse);
    };
  }, [active, haloPulse, innerWave, tier.id, waveA, waveB]);

  const boxWidth = isLg ? 104 : Math.round(23 * tier.pillScale);
  const boxHeight = isLg ? 114 : Math.round(26 * tier.pillScale);
  const containerW = isLg ? 108 : 26;
  const containerH = isLg ? 114 : 26;

  // Pivot flame layers around the campfire base (y=432 inside the viewBox)
  const viewBox = isLg ? '95 162 270 318' : '142 200 176 244';
  const baseRatioY = isLg ? (432 - 162) / 318 : (432 - 200) / 244;
  const pivotDy = (baseRatioY - 0.5) * boxHeight;

  const haloStyle = useAnimatedStyle(() => ({
    opacity: streakDays === 0 ? 0.25 : 0.65 + haloPulse.value * 0.3,
    transform: [{ scale: 0.94 + haloPulse.value * 0.1 }],
  }));

  const outerLayerAStyle = useAnimatedStyle(() => {
    const w = waveA.value;
    return {
      transform: [
        { translateY: pivotDy },
        { scaleX: 1 - Math.abs(w) * 0.04 },
        { scaleY: 1 + w * 0.06 },
        { skewX: `${w * 4.5}deg` },
        { rotate: `${w * 2.5}deg` },
        { translateY: -pivotDy },
      ],
    };
  });

  const outerLayerBStyle = useAnimatedStyle(() => {
    const w = waveB.value;
    return {
      transform: [
        { translateY: pivotDy },
        { scaleX: 1 + Math.abs(w) * 0.05 },
        { scaleY: 0.98 - w * 0.06 },
        { skewX: `${-w * 5}deg` },
        { translateY: -pivotDy },
      ],
    };
  });

  const midLayerStyle = useAnimatedStyle(() => {
    const w = waveB.value;
    return {
      transform: [
        { translateY: pivotDy },
        { scaleX: 1 - w * 0.04 },
        { scaleY: 1 + w * 0.07 },
        { skewX: `${w * 4.2}deg` },
        { translateY: -pivotDy },
      ],
    };
  });

  const innerLayerStyle = useAnimatedStyle(() => {
    const w = innerWave.value;
    return {
      transform: [
        { translateY: pivotDy },
        { scaleX: 1 + w * 0.045 },
        { scaleY: 1 - w * 0.055 },
        { skewX: `${-w * 3.8}deg` },
        { translateY: -pivotDy },
      ],
    };
  });

  const coreLayerStyle = useAnimatedStyle(() => {
    const w = innerWave.value;
    return {
      transform: [
        { translateY: pivotDy },
        { scaleX: 0.96 + Math.abs(w) * 0.07 },
        { scaleY: 1.03 - Math.abs(w) * 0.05 },
        { translateY: -pivotDy },
      ],
    };
  });

  const wispyParticles: RisingWispConfig[] = [];
  if (active) {
    if (isLg) {
      if (streakDays >= 1) {
        wispyParticles.push({
          xRatio: 0.36,
          yRatio: 0.35,
          swayPx: -5,
          risePx: 26,
          durationMs: 1260,
          delayMs: 0,
          kind: 'droplet',
          color: palette.flakes[0],
          ink: palette.ink,
          sizePx: 12,
        });
      }
      if (streakDays >= 7) {
        wispyParticles.push(
          {
            xRatio: 0.65,
            yRatio: 0.34,
            swayPx: 5,
            risePx: 28,
            durationMs: 1340,
            delayMs: 420,
            kind: 'droplet',
            color: palette.flakes[1],
            ink: palette.ink,
            sizePx: 11,
          },
          {
            xRatio: 0.51,
            yRatio: 0.24,
            swayPx: 3,
            risePx: 26,
            durationMs: 1180,
            delayMs: 220,
            kind: 'droplet',
            color: palette.flakes[2],
            ink: palette.ink,
            sizePx: 10,
          },
          {
            xRatio: 0.26,
            yRatio: 0.44,
            swayPx: -6,
            risePx: 30,
            durationMs: 1550,
            delayMs: 150,
            kind: 'star',
            color: palette.sparks[0],
            ink: palette.ink,
            sizePx: 10,
          }
        );
      }
      if (streakDays >= 30) {
        wispyParticles.push(
          {
            xRatio: 0.74,
            yRatio: 0.41,
            swayPx: 6,
            risePx: 32,
            durationMs: 1680,
            delayMs: 650,
            kind: 'star',
            color: palette.sparks[1],
            ink: palette.ink,
            sizePx: 10,
          },
          {
            xRatio: 0.48,
            yRatio: 0.32,
            swayPx: -3,
            risePx: 34,
            durationMs: 1420,
            delayMs: 920,
            kind: 'spark',
            color: palette.sparks[2],
            ink: palette.ink,
            sizePx: 4.5,
          }
        );
      }
      if (streakDays >= 100) {
        wispyParticles.push({
          xRatio: 0.56,
          yRatio: 0.26,
          swayPx: 4,
          risePx: 30,
          durationMs: 1380,
          delayMs: 480,
          kind: 'star',
          color: '#ffffff',
          ink: palette.ink,
          sizePx: 9,
        });
      }
    } else {
      if (streakDays >= 7) {
        wispyParticles.push({
          xRatio: 0.52,
          yRatio: 0.22,
          swayPx: 2,
          risePx: 7,
          durationMs: 1150,
          delayMs: 0,
          kind: streakDays >= 30 ? 'star' : 'droplet',
          color: palette.flakes[2],
          ink: palette.ink,
          sizePx: 6,
        });
      }
      if (streakDays >= 30) {
        wispyParticles.push({
          xRatio: 0.32,
          yRatio: 0.32,
          swayPx: -2,
          risePx: 8,
          durationMs: 1350,
          delayMs: 480,
          kind: 'spark',
          color: palette.sparks[0],
          ink: palette.ink,
          sizePx: 2.5,
        });
      }
    }
  }

  return (
    <View style={[styles.container, { width: containerW, height: containerH }]}>
      <View style={[styles.stageBox, { width: boxWidth, height: boxHeight }]}>
        {/* Layer 0: Ambient Heat Halo */}
        <Animated.View style={[StyleSheet.absoluteFill, haloStyle]} pointerEvents="none">
          <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
            <Defs>
              <RadialGradient id={`halo-${uid}`} cx="50%" cy="62%" r="50%">
                <Stop offset="0%" stopColor={palette.halo[0]} stopOpacity={0.58} />
                <Stop offset="54%" stopColor={palette.halo[1]} stopOpacity={0.22} />
                <Stop offset="100%" stopColor={palette.halo[1]} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={230} cy={320} rx={132} ry={138} fill={`url(#halo-${uid})`} />
          </Svg>
        </Animated.View>

        {/* Campfire Crossed Logs & Coal Bed (shown in full modal hero view) */}
        {isLg ? (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
              <Defs>
                <RadialGradient id={`coal-${uid}`} cx="50%" cy="50%" r="54%">
                  <Stop offset="0%" stopColor={palette.coal[0]} stopOpacity={0.96} />
                  <Stop offset="48%" stopColor={palette.coal[1]} stopOpacity={0.72} />
                  <Stop offset="100%" stopColor={palette.coal[1]} stopOpacity={0} />
                </RadialGradient>
                <LinearGradient id={`logFront-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#703e26" />
                  <Stop offset="50%" stopColor="#422114" />
                  <Stop offset="100%" stopColor="#220f08" />
                </LinearGradient>
                <LinearGradient id={`logBack-${uid}`} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#582e1b" />
                  <Stop offset="100%" stopColor="#1d0d07" />
                </LinearGradient>
              </Defs>

              <Ellipse cx={230} cy={446} rx={132} ry={28} fill={`url(#coal-${uid})`} />
              <Ellipse cx={230} cy={462} rx={130} ry={16} fill="#070303" opacity={0.74} />

              {/* Back Log */}
              <Path
                d="M108 432 C110 420, 124 416, 148 420 L334 446 C348 448, 352 462, 340 468 C326 472, 304 468, 282 464 L116 448 C106 446, 106 438, 108 432 Z"
                fill={`url(#logBack-${uid})`}
                stroke="#170905"
                strokeWidth={3.8}
                strokeLinejoin="round"
              />
              <Ellipse
                cx={114}
                cy={438}
                rx={9.5}
                ry={12.5}
                fill="#7c472a"
                stroke="#170905"
                strokeWidth={3}
              />
              <Ellipse cx={114} cy={438} rx={4} ry={5.5} fill="none" stroke="#3c1e11" strokeWidth={1.8} />

              {/* Front Log */}
              <Path
                d="M352 430 C350 418, 336 414, 312 419 L126 448 C112 450, 110 464, 122 470 C136 474, 158 470, 182 466 L344 447 C354 445, 354 437, 352 430 Z"
                fill={`url(#logFront-${uid})`}
                stroke="#170905"
                strokeWidth={3.8}
                strokeLinejoin="round"
              />
              <Path
                d="M312 423 Q260 431 206 439"
                fill="none"
                stroke={palette.rim}
                strokeWidth={2.4}
                strokeLinecap="round"
                opacity={0.7}
              />
              <Path
                d="M210 452 Q178 456 150 460"
                fill="none"
                stroke="#220f08"
                strokeWidth={2.6}
                strokeLinecap="round"
              />
              <Ellipse
                cx={346}
                cy={437}
                rx={9.5}
                ry={12.5}
                fill="#8b5130"
                stroke="#170905"
                strokeWidth={3}
              />
              <Ellipse cx={346} cy={437} rx={4} ry={5.5} fill="none" stroke="#422012" strokeWidth={1.8} />

              {/* Glowing Coals & Cracks */}
              <Ellipse
                cx={180}
                cy={452}
                rx={14}
                ry={8.5}
                fill="#2c120b"
                stroke="#140704"
                strokeWidth={2.6}
              />
              <Ellipse
                cx={230}
                cy={458}
                rx={18}
                ry={9.5}
                fill="#2c120b"
                stroke="#140704"
                strokeWidth={2.6}
              />
              <Ellipse
                cx={280}
                cy={452}
                rx={13.5}
                ry={8}
                fill="#2c120b"
                stroke="#140704"
                strokeWidth={2.6}
              />
              <G fill="none" strokeLinecap="round">
                <Path d="M168 438 Q198 430 230 438" stroke={palette.cracks[0]} strokeWidth={4.5} />
                <Path d="M226 442 Q258 432 290 440" stroke={palette.cracks[1]} strokeWidth={4} />
                <Path d="M194 446 Q230 438 266 446" stroke={palette.cracks[2]} strokeWidth={2.8} />
                <Circle cx={182} cy={452} r={3.2} fill={palette.cracks[0]} />
                <Circle cx={230} cy={457} r={4.2} fill={palette.cracks[2]} />
                <Circle cx={278} cy={451} r={3.0} fill={palette.cracks[1]} />
              </G>
            </Svg>
          </View>
        ) : null}

        {/* Comic Ink Outline Pass Behind Outer S/C-Curve Tongues */}
        <Animated.View style={[StyleSheet.absoluteFill, outerLayerAStyle]} pointerEvents="none">
          <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
            <G
              fill={palette.ink}
              stroke={palette.ink}
              strokeWidth={isLg ? 10 : 11}
              strokeLinejoin="round"
            >
              <Path d={BASE_CUP_OUTER} />
              <Path d={TONGUE_LG_L} />
              <Path d={TONGUE_LG_R} />
              <Path d={TONGUE_SM_L} transform="translate(0, -38)" />
            </G>
          </Svg>
        </Animated.View>

        <Animated.View style={[StyleSheet.absoluteFill, outerLayerBStyle]} pointerEvents="none">
          <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
            <G
              fill={palette.ink}
              stroke={palette.ink}
              strokeWidth={isLg ? 10 : 11}
              strokeLinejoin="round"
            >
              <G x={-22} y={-10} rotation={-9} origin="230, 430">
                <Path d={TONGUE_MD_L} />
              </G>
              <G x={22} y={-10} rotation={9} origin="230, 430">
                <Path d={TONGUE_MD_R} />
              </G>
            </G>
          </Svg>
        </Animated.View>

        {/* Layer 1A & 1B: Outer Crimson/Tier S-Curve Cel-Shaded Fill */}
        <Animated.View style={[StyleSheet.absoluteFill, outerLayerAStyle]} pointerEvents="none">
          <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
            <G fill={palette.outer}>
              <Path d={BASE_CUP_OUTER} />
              <Path d={TONGUE_LG_L} />
              <Path d={TONGUE_LG_R} />
              <Path d={TONGUE_SM_L} transform="translate(0, -38)" />
            </G>
          </Svg>
        </Animated.View>

        <Animated.View style={[StyleSheet.absoluteFill, outerLayerBStyle]} pointerEvents="none">
          <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
            <G fill={palette.outer}>
              <G x={-22} y={-10} rotation={-9} origin="230, 430">
                <Path d={TONGUE_MD_L} />
              </G>
              <G x={22} y={-10} rotation={9} origin="230, 430">
                <Path d={TONGUE_MD_R} />
              </G>
            </G>
          </Svg>
        </Animated.View>

        {/* Layer 2: Mid Blazing Orange S-Curve Stream */}
        <Animated.View style={[StyleSheet.absoluteFill, midLayerStyle]} pointerEvents="none">
          <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
            <G fill={palette.mid}>
              <Path d={BASE_CUP_MID} />
              <Path d={TONGUE_MD_L} />
              <Path d={TONGUE_MD_R} />
              <G x={-16} y={-6} rotation={-6} origin="230, 426">
                <Path d={TONGUE_SM_L} />
              </G>
              <G x={16} y={-6} rotation={6} origin="230, 426">
                <Path d={TONGUE_SM_R} />
              </G>
            </G>
          </Svg>
        </Animated.View>

        {/* Layer 3: Inner Golden-Yellow Stream */}
        <Animated.View style={[StyleSheet.absoluteFill, innerLayerStyle]} pointerEvents="none">
          <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
            <G fill={palette.inner}>
              <Path d={BASE_CUP_INNER} />
              <Path d={TONGUE_SM_L} />
              <Path d={TONGUE_SM_R} />
            </G>
          </Svg>
        </Animated.View>

        {/* Layer 4: Incandescent White-Hot Core Teardrop */}
        <Animated.View style={[StyleSheet.absoluteFill, coreLayerStyle]} pointerEvents="none">
          <Svg width={boxWidth} height={boxHeight} viewBox={viewBox}>
            <G fill={palette.core}>
              <Path d={BASE_CUP_CORE} />
              <Path d={TONGUE_CORE} />
            </G>
          </Svg>
        </Animated.View>

        {/* Detached Tapered S-Curve Wisps, 4-Point Cartoon Stars & Sparks */}
        {wispyParticles.map((cfg, idx) => (
          <RisingWisp key={`${tier.id}-${size}-${idx}`} cfg={cfg} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  stageBox: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wispAnchor: {
    position: 'absolute',
  },
});
