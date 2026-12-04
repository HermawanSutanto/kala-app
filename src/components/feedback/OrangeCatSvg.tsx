import React, { useId } from 'react';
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

export type CatExpressionMode = 'peek' | 'lock' | 'happy';

interface OrangeCatSvgProps {
  size?: number;
  mode?: CatExpressionMode;
  blinking?: boolean;
  compact?: boolean;
}

/**
 * Peeking Orange Tabby Cat SVG with dilating amber eyes, tabby stripes,
 * ear shapes, :3 smile, and happy ^ ^ eye expression.
 */
export function OrangeCatSvg({
  size = 180,
  mode = 'peek',
  blinking = false,
  compact = false,
}: OrangeCatSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const viewBox = compact ? '70 394 220 210' : '42 392 276 254';
  const height = compact
    ? Math.round(size * (210 / 220))
    : Math.round(size * (254 / 276));

  const pupilRadius = mode === 'lock' ? 13.8 : 10.2;

  return (
    <Svg width={size} height={height} viewBox={viewBox}>
      <Defs>
        <LinearGradient id={`catFur-${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <Stop offset="0%" stopColor="#fdba74" />
          <Stop offset="50%" stopColor="#f59e4b" />
          <Stop offset="100%" stopColor="#d97736" />
        </LinearGradient>

        <LinearGradient id={`catBody-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#f59e4b" />
          <Stop offset="100%" stopColor="#c26327" />
        </LinearGradient>

        <LinearGradient id={`earInner-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#fbcfe8" />
          <Stop offset="100%" stopColor="#f472b6" />
        </LinearGradient>

        <RadialGradient id={`amberEye-${uid}`} cx="45%" cy="40%" r="55%">
          <Stop offset="0%" stopColor="#fef08a" />
          <Stop offset="55%" stopColor="#f59e0b" />
          <Stop offset="100%" stopColor="#b45309" />
        </RadialGradient>
      </Defs>

      {/* Shoulders & Cream Chest (full overlay mode) */}
      {!compact ? (
        <G>
          <Path
            d="M 48 645 C 58 552 108 518 180 518 C 252 518 302 552 312 645 Z"
            fill={`url(#catBody-${uid})`}
          />
          <Ellipse cx={180} cy={610} rx={54} ry={44} fill="#fff7ed" opacity={0.88} />
        </G>
      ) : null}

      {/* Left & Right Ears */}
      <G>
        <Path
          d="M 92 478 C 82 422 98 394 122 406 C 140 415 152 438 158 456 Z"
          fill={`url(#catFur-${uid})`}
        />
        <Path
          d="M 103 468 C 98 432 108 416 122 423 C 134 429 142 444 146 456 Z"
          fill={`url(#earInner-${uid})`}
        />
        <Path
          d="M 268 478 C 278 422 262 394 238 406 C 220 415 208 438 202 456 Z"
          fill={`url(#catFur-${uid})`}
        />
        <Path
          d="M 257 468 C 262 432 252 416 238 423 C 226 429 218 444 214 456 Z"
          fill={`url(#earInner-${uid})`}
        />
      </G>

      {/* Rounded Cat Head */}
      <Path
        d="M 180 434 C 120 434 86 472 86 522 C 86 568 124 594 180 594 C 236 594 274 568 274 522 C 274 472 240 434 180 434 Z"
        fill={`url(#catFur-${uid})`}
      />

      {/* Forehead Tabby Stripes */}
      <G fill="#b45309" opacity={0.65}>
        <Path d="M 176 435 C 176 452 178 464 180 468 C 182 464 184 452 184 435 Z" />
        <Path d="M 157 439 C 160 452 164 462 167 465 C 169 460 166 449 164 437 Z" />
        <Path d="M 203 439 C 200 452 196 462 193 465 C 191 460 194 449 196 437 Z" />
      </G>

      {/* Cheek Tabby Stripes */}
      <G stroke="#b45309" strokeWidth={3.2} strokeLinecap="round" opacity={0.55} fill="none">
        <Path d="M 92 516 Q 104 514 112 518" />
        <Path d="M 94 528 Q 106 526 114 530" />
        <Path d="M 268 516 Q 256 514 248 518" />
        <Path d="M 266 528 Q 254 526 246 530" />
      </G>

      {/* Rosy Cheeks */}
      <Ellipse cx={122} cy={542} rx={14} ry={8} fill="#f472b6" opacity={0.38} />
      <Ellipse cx={238} cy={542} rx={14} ry={8} fill="#f472b6" opacity={0.38} />

      {/* Eyes */}
      {mode === 'happy' ? (
        <G fill="none" stroke="#431407" strokeWidth={4.2} strokeLinecap="round">
          <Path d="M 124 516 Q 142 498 160 516" />
          <Path d="M 200 516 Q 218 498 236 516" />
        </G>
      ) : blinking ? (
        <G fill="none" stroke="#431407" strokeWidth={4} strokeLinecap="round">
          <Path d="M 124 514 Q 142 520 160 514" />
          <Path d="M 200 514 Q 218 520 236 514" />
        </G>
      ) : (
        <G>
          <G transform="translate(142, 514)">
            <Circle cx={0} cy={0} r={19} fill={`url(#amberEye-${uid})`} stroke="#78350f" strokeWidth={2} />
            <Circle cx={0} cy={0} r={pupilRadius} fill="#1c1018" />
            <Circle cx={-6} cy={-6} r={4.8} fill="#ffffff" />
            <Circle cx={5} cy={5} r={2.2} fill="#ffffff" opacity={0.88} />
          </G>
          <G transform="translate(218, 514)">
            <Circle cx={0} cy={0} r={19} fill={`url(#amberEye-${uid})`} stroke="#78350f" strokeWidth={2} />
            <Circle cx={0} cy={0} r={pupilRadius} fill="#1c1018" />
            <Circle cx={-6} cy={-6} r={4.8} fill="#ffffff" />
            <Circle cx={5} cy={5} r={2.2} fill="#ffffff" opacity={0.88} />
          </G>
        </G>
      )}

      {/* Golden Eye Sparkles when Pouncing/Locking Target */}
      {mode === 'lock' ? (
        <G fill="#fef08a">
          <Path d="M 108 486 L 110 492 L 116 494 L 110 496 L 108 502 L 106 496 L 100 494 L 106 492 Z" />
          <Path d="M 252 486 L 254 492 L 260 494 L 254 496 L 252 502 L 250 496 L 244 494 L 250 492 Z" />
        </G>
      ) : null}

      {/* Muzzle, Pink Nose & :3 Mouth */}
      <G transform="translate(180, 542)">
        <Ellipse cx={-11} cy={4} rx={15} ry={12} fill="#fff7ed" />
        <Ellipse cx={11} cy={4} rx={15} ry={12} fill="#fff7ed" />
        <Path d="M -7 -5 Q 0 -8 7 -5 Q 5 2 0 4 Q -5 2 -7 -5 Z" fill="#f472b6" />
        <Path
          d="M 0 4 L 0 9 M -12 8 Q -6 15 0 9 Q 6 15 12 8"
          fill="none"
          stroke="#5c2818"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>

      {/* Whiskers */}
      <G fill="none" stroke="#fff7ed" strokeWidth={2} strokeLinecap="round" opacity={0.88}>
        <Path d="M 118 536 Q 86 530 62 536" />
        <Path d="M 116 546 Q 84 548 64 558" />
        <Path d="M 242 536 Q 274 530 298 536" />
        <Path d="M 244 546 Q 276 548 296 558" />
      </G>
    </Svg>
  );
}

interface CatPawSvgProps {
  size?: number;
}

/**
 * Fluffy white & orange cat paw centered precisely at (0, 0) on the main heart-shaped toe bean.
 */
export function CatPawSvg({ size = 100 }: CatPawSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = Math.round(size * (226 / 100));

  return (
    <Svg width={size} height={height} viewBox="-50 -54 100 226">
      <Defs>
        <LinearGradient id={`pawArm-${uid}`} x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0%" stopColor="#d97736" />
          <Stop offset="48%" stopColor="#f59e4b" />
          <Stop offset="68%" stopColor="#fef3c7" />
          <Stop offset="100%" stopColor="#ffffff" />
        </LinearGradient>

        <RadialGradient id={`pawPad-${uid}`} cx="42%" cy="35%" r="65%">
          <Stop offset="0%" stopColor="#ffffff" />
          <Stop offset="72%" stopColor="#fff7ed" />
          <Stop offset="100%" stopColor="#fed7aa" />
        </RadialGradient>

        <RadialGradient id={`toeBean-${uid}`} cx="38%" cy="32%" r="68%">
          <Stop offset="0%" stopColor="#fce7f3" />
          <Stop offset="45%" stopColor="#f9a8d4" />
          <Stop offset="100%" stopColor="#ec4899" />
        </RadialGradient>
      </Defs>

      {/* Soft Arm */}
      <Path
        d="M -27 16 C -31 58 -33 112 -32 168 L 32 168 C 33 112 31 58 27 16 Z"
        fill={`url(#pawArm-${uid})`}
      />

      {/* Orange Arm Tabby Stripes */}
      <G fill="#b45309" opacity={0.45}>
        <Path d="M -31 74 Q -14 68 -8 74 Q -16 80 -31 82 Z" />
        <Path d="M 31 86 Q 14 80 8 86 Q 16 92 31 94 Z" />
        <Path d="M -32 114 Q -12 108 -6 114 Q -14 120 -32 122 Z" />
      </G>

      {/* Fluffy White Paw Pad */}
      <Path
        d="M 0 -46 C -12 -46 -18 -38 -20 -30 C -28 -34 -39 -26 -37 -12 C -36 -2 -32 8 -28 18 C -22 30 -12 36 0 36 C 12 36 22 30 28 18 C 32 8 36 -2 37 -12 C 39 -26 28 -34 20 -30 C 18 -38 12 -46 0 -46 Z"
        fill={`url(#pawPad-${uid})`}
        stroke="#fed7aa"
        strokeWidth={1.4}
      />

      {/* Finger Separation Lines */}
      <G fill="none" stroke="#fdba74" strokeWidth={1.4} strokeLinecap="round" opacity={0.65}>
        <Path d="M -19 -28 Q -17 -18 -14 -14" />
        <Path d="M 0 -42 Q 0 -32 0 -24" />
        <Path d="M 19 -28 Q 17 -18 14 -14" />
      </G>

      {/* 4 Pink Finger Toe Beans */}
      <G rotation={-22} origin="-24, -14">
        <Ellipse cx={-24} cy={-14} rx={7.2} ry={9.4} fill={`url(#toeBean-${uid})`} />
        <Ellipse cx={-25.5} cy={-17} rx={2} ry={3} fill="#ffffff" opacity={0.55} />
      </G>
      <G rotation={-7} origin="-9, -28">
        <Ellipse cx={-9} cy={-28} rx={7.4} ry={9.8} fill={`url(#toeBean-${uid})`} />
        <Ellipse cx={-10.5} cy={-31} rx={2.2} ry={3.2} fill="#ffffff" opacity={0.55} />
      </G>
      <G rotation={7} origin="9, -28">
        <Ellipse cx={9} cy={-28} rx={7.4} ry={9.8} fill={`url(#toeBean-${uid})`} />
        <Ellipse cx={7.5} cy={-31} rx={2.2} ry={3.2} fill="#ffffff" opacity={0.55} />
      </G>
      <G rotation={22} origin="24, -14">
        <Ellipse cx={24} cy={-14} rx={7.2} ry={9.4} fill={`url(#toeBean-${uid})`} />
        <Ellipse cx={22.5} cy={-17} rx={2} ry={3} fill="#ffffff" opacity={0.55} />
      </G>

      {/* Main Heart-Shaped Center Toe Bean at (0, 0) */}
      <Path
        d="M 0 -13 C -7 -13 -12 -8 -16 -3 C -22 4 -18 17 -8 16 C -4 15.5 -2 13 0 13 C 2 13 4 15.5 8 16 C 18 17 22 4 16 -3 C 12 -8 7 -13 0 -13 Z"
        fill={`url(#toeBean-${uid})`}
      />
      <G rotation={-18} origin="-5, -4">
        <Ellipse cx={-5} cy={-4} rx={4.2} ry={2.6} fill="#ffffff" opacity={0.5} />
      </G>
    </Svg>
  );
}
