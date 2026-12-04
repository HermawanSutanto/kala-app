import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export type SnowmanExpressionMode = 'normal' | 'inhale' | 'sneeze' | 'splat';

interface SnowmanHeadSvgProps {
  size?: number;
  expression?: SnowmanExpressionMode;
}

/**
 * Snowman round snowball head centered at (0, 0) with 4 comedy facial states.
 */
export function SnowmanHeadSvg({ size = 88, expression = 'normal' }: SnowmanHeadSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  return (
    <Svg width={size} height={size} viewBox="-44 -44 88 88">
      <Defs>
        <RadialGradient id={`headBall-${uid}`} cx="35%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#ffffff" />
          <Stop offset="62%" stopColor="#eef6ff" />
          <Stop offset="100%" stopColor="#bdd7f2" />
        </RadialGradient>
      </Defs>

      <Circle
        cx={0}
        cy={0}
        r={39}
        fill={`url(#headBall-${uid})`}
        stroke="#93b7e0"
        strokeWidth={1.4}
      />

      {/* Rosy Cheeks */}
      <Ellipse cx={-21} cy={9} rx={6.5} ry={4} fill="#fb7185" opacity={0.65} />
      <Ellipse cx={21} cy={9} rx={6.5} ry={4} fill="#fb7185" opacity={0.65} />

      {/* Eyes */}
      {expression === 'inhale' || expression === 'sneeze' ? (
        <G fill="none" stroke="#0f172a" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M -19 -11 L -11 -7 L -19 -3" />
          <Path d="M 19 -11 L 11 -7 L 19 -3" />
        </G>
      ) : expression === 'splat' ? (
        <G>
          <Circle cx={-14} cy={-7} r={7.5} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} />
          <Circle cx={-12.2} cy={-6} r={2.6} fill="#0f172a" />
          <Circle cx={-13.2} cy={-7.5} r={0.9} fill="#ffffff" />

          <Circle cx={14} cy={-7} r={7.5} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} />
          <Circle cx={12.2} cy={-8} r={2.6} fill="#0f172a" />
          <Circle cx={11.2} cy={-9.2} r={0.9} fill="#ffffff" />
        </G>
      ) : (
        <G>
          <Circle cx={-14} cy={-7} r={5} fill="#0f172a" />
          <Circle cx={-15.6} cy={-8.6} r={1.8} fill="#ffffff" />
          <Circle cx={14} cy={-7} r={5} fill="#0f172a" />
          <Circle cx={12.4} cy={-8.6} r={1.8} fill="#ffffff" />
        </G>
      )}

      {/* Mouth */}
      {expression === 'sneeze' ? (
        <G transform="translate(0, 16)">
          <Ellipse cx={0} cy={0} rx={8.5} ry={7} fill="#0f172a" />
          <Ellipse cx={0} cy={3.5} rx={4.5} ry={2.2} fill="#f43f5e" />
        </G>
      ) : expression === 'inhale' || expression === 'splat' ? (
        <G transform="translate(0, 16)">
          <Ellipse cx={0} cy={0} rx={5.8} ry={7.4} fill="#0f172a" />
          <Ellipse cx={0} cy={3.5} rx={3.0} ry={1.7} fill="#f43f5e" />
        </G>
      ) : (
        <Path
          d="M -10 13 Q 0 22 10 13"
          fill="none"
          stroke="#0f172a"
          strokeWidth={2.8}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}

interface SnowmanHatSvgProps {
  size?: number;
}

/**
 * Classic black magician top hat with crimson ribbon & green holly berry.
 */
export function SnowmanHatSvg({ size = 84 }: SnowmanHatSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = Math.round(size * (58 / 84));

  return (
    <Svg width={size} height={height} viewBox="-42 -46 84 58">
      <Defs>
        <LinearGradient id={`hatGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#1e293b" />
          <Stop offset="35%" stopColor="#334155" />
          <Stop offset="100%" stopColor="#0f172a" />
        </LinearGradient>
      </Defs>

      <Ellipse cx={0} cy={2} rx={38} ry={8} fill="#0f172a" />
      <Rect x={-25} y={-42} width={50} height={44} rx={5} fill={`url(#hatGrad-${uid})`} />
      <Rect x={-25} y={-11} width={50} height={10} fill="#dc2626" />
      <G rotation={-24} origin="14, -10">
        <Ellipse cx={14} cy={-10} rx={7} ry={3.5} fill="#16a34a" />
      </G>
      <G rotation={18} origin="20, -6">
        <Ellipse cx={20} cy={-6} rx={6} ry={3} fill="#15803d" />
      </G>
      <Circle cx={15} cy={-6} r={3} fill="#ef4444" />
    </Svg>
  );
}

interface SnowmanCarrotSvgProps {
  size?: number;
}

/**
 * Textured orange carrot nose pointing right from (0, 0).
 */
export function SnowmanCarrotSvg({ size = 34 }: SnowmanCarrotSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = Math.round(size * (20 / 34));

  return (
    <Svg width={size} height={height} viewBox="-4 -10 34 20">
      <Defs>
        <LinearGradient id={`carrotGrad-${uid}`} x1="0" y1="0" x2="1" y2="0.3">
          <Stop offset="0%" stopColor="#fb923c" />
          <Stop offset="55%" stopColor="#f97316" />
          <Stop offset="100%" stopColor="#ea580c" />
        </LinearGradient>
      </Defs>

      <Path
        d="M 0 -5 L 26 2 L 0 6 Z"
        fill={`url(#carrotGrad-${uid})`}
        stroke="#c2410c"
        strokeWidth={0.9}
        strokeLinejoin="round"
      />
      <Path d="M 8 -2 L 8 3.5" stroke="#c2410c" strokeWidth={1} opacity={0.65} />
      <Path d="M 15 -0.5 L 15 3" stroke="#c2410c" strokeWidth={1} opacity={0.65} />
    </Svg>
  );
}

interface SnowmanBodySvgProps {
  width?: number;
  height?: number;
  armRaiseDeg?: number;
  showAllButtons?: boolean;
}

/**
 * Snowman lower/torso snowball, red-white scarf, and twig arms (base grounded at 0, 0).
 */
export function SnowmanBodySvg({
  width = 180,
  height = 146,
  armRaiseDeg = 0,
  showAllButtons = false,
}: SnowmanBodySvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  return (
    <Svg width={width} height={height} viewBox="-108 -164 216 174">
      <Defs>
        <RadialGradient id={`snowBall-${uid}`} cx="35%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#ffffff" />
          <Stop offset="62%" stopColor="#eef6ff" />
          <Stop offset="100%" stopColor="#bdd7f2" />
        </RadialGradient>

        <LinearGradient id={`scarfGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#ef4444" />
          <Stop offset="100%" stopColor="#b91c1c" />
        </LinearGradient>
      </Defs>

      {/* Oval Snow Shadow */}
      <Ellipse cx={0} cy={0} rx={68} ry={15} fill="#6489b5" opacity={0.32} />

      {/* Twig Arms */}
      <G rotation={armRaiseDeg} origin="-52, -108">
        <Path
          d="M -52 -108 L -98 -126 M -80 -119 L -90 -134 M -86 -121 L -100 -112"
          stroke="#6b3f23"
          strokeWidth={6}
          strokeLinecap="round"
          fill="none"
        />
      </G>
      <G rotation={-armRaiseDeg} origin="52, -108">
        <Path
          d="M 52 -108 L 98 -126 M 80 -119 L 90 -134 M 86 -121 L 100 -112"
          stroke="#6b3f23"
          strokeWidth={6}
          strokeLinecap="round"
          fill="none"
        />
      </G>

      {/* Lower & Middle Snowballs */}
      <Ellipse
        cx={0}
        cy={-54}
        rx={64}
        ry={56}
        fill={`url(#snowBall-${uid})`}
        stroke="#93b7e0"
        strokeWidth={1.5}
      />
      <Ellipse
        cx={0}
        cy={-112}
        rx={48}
        ry={42}
        fill={`url(#snowBall-${uid})`}
        stroke="#93b7e0"
        strokeWidth={1.5}
      />

      {/* Coal Buttons */}
      <Circle cx={0} cy={-68} r={5.8} fill="#1e293b" />
      <Circle cx={-1.5} cy={-69.5} r={1.4} fill="#64748b" />
      {showAllButtons ? (
        <G>
          <Circle cx={0} cy={-94} r={5.4} fill="#1e293b" />
          <Circle cx={-1.5} cy={-95.5} r={1.4} fill="#64748b" />
          <Circle cx={0} cy={-118} r={5} fill="#1e293b" />
          <Circle cx={-1.5} cy={-119.5} r={1.4} fill="#64748b" />
        </G>
      ) : null}

      {/* Red-White Striped Scarf */}
      <G transform="translate(0, -142)">
        <G transform="translate(22, 6)">
          <Path d="M -8 -4 L 12 -2 L 18 46 L -2 48 Z" fill="#dc2626" />
          <G rotation={6} origin="8, 16">
            <Rect x={0} y={14} width={15} height={5} fill="#ffffff" opacity={0.92} />
          </G>
          <G rotation={6} origin="8, 32">
            <Rect x={1} y={30} width={16} height={5} fill="#ffffff" opacity={0.92} />
          </G>
        </G>
        <Rect x={-39} y={-8} width={78} height={19} rx={9} fill={`url(#scarfGrad-${uid})`} />
        <Rect x={-24} y={-8} width={6} height={19} fill="#ffffff" opacity={0.9} />
        <Rect x={10} y={-8} width={6} height={19} fill="#ffffff" opacity={0.9} />
      </G>
    </Svg>
  );
}

interface SnowmanFullSvgProps {
  size?: number;
}

/**
 * Complete assembled Snowman with carrot nose & black top hat for idle corner & modal preview.
 */
export function SnowmanFullSvg({ size = 44 }: SnowmanFullSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = Math.round(size * (248 / 206));

  return (
    <Svg width={size} height={height} viewBox="-103 -238 206 248">
      <Defs>
        <RadialGradient id={`fullBall-${uid}`} cx="35%" cy="28%" r="72%">
          <Stop offset="0%" stopColor="#ffffff" />
          <Stop offset="62%" stopColor="#eef6ff" />
          <Stop offset="100%" stopColor="#bdd7f2" />
        </RadialGradient>
        <LinearGradient id={`fullScarf-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#ef4444" />
          <Stop offset="100%" stopColor="#b91c1c" />
        </LinearGradient>
        <LinearGradient id={`fullHat-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#1e293b" />
          <Stop offset="35%" stopColor="#334155" />
          <Stop offset="100%" stopColor="#0f172a" />
        </LinearGradient>
        <LinearGradient id={`fullCarrot-${uid}`} x1="0" y1="0" x2="1" y2="0.3">
          <Stop offset="0%" stopColor="#fb923c" />
          <Stop offset="55%" stopColor="#f97316" />
          <Stop offset="100%" stopColor="#ea580c" />
        </LinearGradient>
      </Defs>

      <Ellipse cx={0} cy={0} rx={68} ry={15} fill="#6489b5" opacity={0.28} />
      <Path
        d="M -52 -108 L -98 -126 M -80 -119 L -90 -134 M -86 -121 L -100 -112"
        stroke="#6b3f23"
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M 52 -108 L 98 -126 M 80 -119 L 90 -134 M 86 -121 L 100 -112"
        stroke="#6b3f23"
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />

      <Ellipse cx={0} cy={-54} rx={64} ry={56} fill={`url(#fullBall-${uid})`} stroke="#93b7e0" strokeWidth={1.5} />
      <Ellipse cx={0} cy={-112} rx={48} ry={42} fill={`url(#fullBall-${uid})`} stroke="#93b7e0" strokeWidth={1.5} />

      <Circle cx={0} cy={-68} r={5.8} fill="#1e293b" />
      <Circle cx={0} cy={-94} r={5.4} fill="#1e293b" />
      <Circle cx={0} cy={-118} r={5.0} fill="#1e293b" />

      {/* Scarf */}
      <G transform="translate(0, -142)">
        <Path d="M 14 2 L 34 4 L 40 52 L 20 54 Z" fill="#dc2626" />
        <Rect x={-39} y={-8} width={78} height={19} rx={9} fill={`url(#fullScarf-${uid})`} />
        <Rect x={-24} y={-8} width={6} height={19} fill="#ffffff" opacity={0.9} />
        <Rect x={10} y={-8} width={6} height={19} fill="#ffffff" opacity={0.9} />
      </G>

      {/* Head */}
      <G transform="translate(0, -178)">
        <Circle cx={0} cy={0} r={39} fill={`url(#fullBall-${uid})`} stroke="#93b7e0" strokeWidth={1.4} />
        <Ellipse cx={-21} cy={9} rx={6.5} ry={4} fill="#fb7185" opacity={0.65} />
        <Ellipse cx={21} cy={9} rx={6.5} ry={4} fill="#fb7185" opacity={0.65} />
        <Circle cx={-14} cy={-7} r={5} fill="#0f172a" />
        <Circle cx={-15.6} cy={-8.6} r={1.8} fill="#ffffff" />
        <Circle cx={14} cy={-7} r={5} fill="#0f172a" />
        <Circle cx={12.4} cy={-8.6} r={1.8} fill="#ffffff" />
        <Path
          d="M -10 13 Q 0 22 10 13"
          fill="none"
          stroke="#0f172a"
          strokeWidth={2.8}
          strokeLinecap="round"
        />
        {/* Carrot Nose */}
        <Path
          d="M 2 -3 L 28 4 L 2 8 Z"
          fill={`url(#fullCarrot-${uid})`}
          stroke="#c2410c"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
      </G>

      {/* Top Hat */}
      <G transform="translate(0, -214)">
        <Ellipse cx={0} cy={2} rx={38} ry={8} fill="#0f172a" />
        <Rect x={-25} y={-24} width={50} height={26} rx={4} fill={`url(#fullHat-${uid})`} />
        <Rect x={-25} y={-9} width={50} height={8} fill="#dc2626" />
        <Circle cx={15} cy={-5} r={3} fill="#ef4444" />
      </G>
    </Svg>
  );
}
