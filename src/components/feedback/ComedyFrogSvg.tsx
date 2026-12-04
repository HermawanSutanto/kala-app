import React, { useId } from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export type FrogExpressionMode = 'idle' | 'aim' | 'shoot' | 'chew';

interface ComedyFrogSvgProps {
  size?: number;
  mode?: FrogExpressionMode;
  pupilOffsetX?: number;
  pupilOffsetY?: number;
  showLilyPad?: boolean;
}

/**
 * Chubby cartoon frog artwork with protruding tracking eyes, throat pouch,
 * happy chewing expression, and optional lilypad base.
 */
export function ComedyFrogSvg({
  size = 128,
  mode = 'idle',
  pupilOffsetX = 0,
  pupilOffsetY = 0,
  showLilyPad = true,
}: ComedyFrogSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const viewBox = showLilyPad ? '-122 -106 244 168' : '-82 -102 164 128';
  const height = showLilyPad
    ? Math.round(size * (168 / 244))
    : Math.round(size * (128 / 164));

  const eyelidY = mode === 'aim' ? -7 : -20;
  const cheekScale = mode === 'chew' ? 1.28 : 1;
  const throatScale = mode === 'aim' || mode === 'chew' ? 1.15 : 1;

  return (
    <Svg width={size} height={height} viewBox={viewBox}>
      <Defs>
        <RadialGradient id={`lilyPad-${uid}`} cx="45%" cy="40%" r="60%">
          <Stop offset="0%" stopColor="#4ade80" />
          <Stop offset="70%" stopColor="#16a34a" />
          <Stop offset="100%" stopColor="#15803d" />
        </RadialGradient>

        <RadialGradient id={`frogGreen-${uid}`} cx="38%" cy="28%" r="70%">
          <Stop offset="0%" stopColor="#86efac" />
          <Stop offset="45%" stopColor="#4ade80" />
          <Stop offset="100%" stopColor="#16a34a" />
        </RadialGradient>

        <RadialGradient id={`frogBelly-${uid}`} cx="50%" cy="35%" r="65%">
          <Stop offset="0%" stopColor="#fef9c3" />
          <Stop offset="75%" stopColor="#fde68a" />
          <Stop offset="100%" stopColor="#fcd34d" />
        </RadialGradient>

        <ClipPath id={`clipEyeL-${uid}`}>
          <Circle cx={0} cy={0} r={14.2} />
        </ClipPath>
        <ClipPath id={`clipEyeR-${uid}`}>
          <Circle cx={0} cy={0} r={14.2} />
        </ClipPath>
      </Defs>

      {/* Lily Pad & Pink Lotus Blossom */}
      {showLilyPad ? (
        <G transform="translate(0, 14)">
          <Ellipse cx={0} cy={6} rx={114} ry={33} fill="#0f5132" opacity={0.35} />
          <Path
            d="M -112 -2 A 112 31 0 1 1 -104 11 L -58 2 Z"
            fill={`url(#lilyPad-${uid})`}
            stroke="#15803d"
            strokeWidth={2}
          />
          <Path
            d="M 0 0 L 92 -8 M 0 0 L 76 16 M 0 0 L -15 26 M 0 0 L -42 -24 M 0 0 L 32 -24"
            stroke="#86efac"
            strokeWidth={1.5}
            opacity={0.45}
            strokeLinecap="round"
          />

          <G transform="translate(88, -14)">
            <G rotation={-22} origin="-10, 2">
              <Ellipse cx={-10} cy={2} rx={11} ry={5} fill="#f472b6" />
            </G>
            <G rotation={22} origin="10, 2">
              <Ellipse cx={10} cy={2} rx={11} ry={5} fill="#f472b6" />
            </G>
            <G rotation={-48} origin="-6, -4">
              <Ellipse cx={-6} cy={-4} rx={9} ry={5} fill="#f9a8d4" />
            </G>
            <G rotation={48} origin="6, -4">
              <Ellipse cx={6} cy={-4} rx={9} ry={5} fill="#f9a8d4" />
            </G>
            <Ellipse cx={0} cy={-6} rx={6} ry={9} fill="#fbcfe8" />
            <Circle cx={0} cy={-2} r={4} fill="#fde047" />
          </G>
        </G>
      ) : null}

      {/* Frog Shadow */}
      <Ellipse cx={0} cy={4} rx={58} ry={13} fill="#14532d" opacity={0.32} />

      {/* Folded Hind Legs */}
      <G rotation={-16} origin="-48, -8">
        <Ellipse
          cx={-48}
          cy={-8}
          rx={22}
          ry={15}
          fill="#22c55e"
          stroke="#15803d"
          strokeWidth={1.5}
        />
      </G>
      <G rotation={16} origin="48, -8">
        <Ellipse
          cx={48}
          cy={-8}
          rx={22}
          ry={15}
          fill="#22c55e"
          stroke="#15803d"
          strokeWidth={1.5}
        />
      </G>

      {/* Main Chubby Body */}
      <Ellipse
        cx={0}
        cy={-34}
        rx={54}
        ry={42}
        fill={`url(#frogGreen-${uid})`}
        stroke="#15803d"
        strokeWidth={1.6}
      />

      {/* Cream Belly */}
      <Ellipse cx={0} cy={-24} rx={37} ry={27} fill={`url(#frogBelly-${uid})`} />

      {/* Expandable Throat Pouch */}
      <Ellipse
        cx={0}
        cy={-40}
        rx={28 * throatScale}
        ry={13 * throatScale}
        fill="#fef08a"
        opacity={0.88}
      />

      {/* Webbed Front Feet */}
      <Path
        d="M -32 -16 L -38 4 M -38 4 L -48 7 M -38 4 L -39 10 M -38 4 L -29 8"
        stroke="#16a34a"
        strokeWidth={6.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M 32 -16 L 38 4 M 38 4 L 48 7 M 38 4 L 39 10 M 38 4 L 29 8"
        stroke="#16a34a"
        strokeWidth={6.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Rosy Cheeks */}
      <Ellipse cx={-34} cy={-44} rx={9 * cheekScale} ry={5.5 * cheekScale} fill="#fb7185" opacity={0.62} />
      <Ellipse cx={34} cy={-44} rx={9 * cheekScale} ry={5.5 * cheekScale} fill="#fb7185" opacity={0.62} />

      {/* Nostrils */}
      <Circle cx={-6} cy={-54} r={1.8} fill="#14532d" />
      <Circle cx={6} cy={-54} r={1.8} fill="#14532d" />

      {/* Left Protruding Eye */}
      <G transform="translate(-26, -74)">
        <Circle
          cx={0}
          cy={0}
          r={19}
          fill={`url(#frogGreen-${uid})`}
          stroke="#15803d"
          strokeWidth={1.6}
        />
        {mode === 'chew' ? (
          <Path
            d="M -9 3 Q 0 -9 9 3"
            fill="none"
            stroke="#0f172a"
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        ) : (
          <G>
            <Circle cx={0} cy={0} r={14} fill="#ffffff" />
            <G transform={`translate(${pupilOffsetX}, ${pupilOffsetY})`}>
              <Circle cx={0} cy={0} r={6.5} fill="#0f172a" />
              <Circle cx={-2.2} cy={-2.2} r={2.3} fill="#ffffff" />
              <Circle cx={2} cy={2} r={1} fill="#ffffff" opacity={0.85} />
            </G>
            <G clipPath={`url(#clipEyeL-${uid})`}>
              <Rect
                x={-16}
                y={eyelidY - 15}
                width={32}
                height={22}
                rx={4}
                fill="#22c55e"
                stroke="#15803d"
                strokeWidth={1.2}
              />
            </G>
          </G>
        )}
      </G>

      {/* Right Protruding Eye */}
      <G transform="translate(26, -74)">
        <Circle
          cx={0}
          cy={0}
          r={19}
          fill={`url(#frogGreen-${uid})`}
          stroke="#15803d"
          strokeWidth={1.6}
        />
        {mode === 'chew' ? (
          <Path
            d="M -9 3 Q 0 -9 9 3"
            fill="none"
            stroke="#0f172a"
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        ) : (
          <G>
            <Circle cx={0} cy={0} r={14} fill="#ffffff" />
            <G transform={`translate(${pupilOffsetX}, ${pupilOffsetY})`}>
              <Circle cx={0} cy={0} r={6.5} fill="#0f172a" />
              <Circle cx={-2.2} cy={-2.2} r={2.3} fill="#ffffff" />
              <Circle cx={2} cy={2} r={1} fill="#ffffff" opacity={0.85} />
            </G>
            <G clipPath={`url(#clipEyeR-${uid})`}>
              <Rect
                x={-16}
                y={eyelidY - 15}
                width={32}
                height={22}
                rx={4}
                fill="#22c55e"
                stroke="#15803d"
                strokeWidth={1.2}
              />
            </G>
          </G>
        )}
      </G>

      {/* 3 Mouth Modes */}
      <G transform="translate(0, -45)">
        {mode === 'shoot' ? (
          <G>
            <Ellipse cx={0} cy={2} rx={22} ry={15} fill="#881337" stroke="#14532d" strokeWidth={2.2} />
            <Ellipse cx={0} cy={9} rx={13} ry={6} fill="#be123c" />
          </G>
        ) : mode === 'chew' ? (
          <Path
            d="M -16 1 Q -8 6 0 1 Q 8 6 16 1"
            fill="none"
            stroke="#14532d"
            strokeWidth={3}
            strokeLinecap="round"
          />
        ) : (
          <Path
            d="M -22 -2 Q 0 10 22 -2"
            fill="none"
            stroke="#14532d"
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}
      </G>
    </Svg>
  );
}

interface ComedyFlySvgProps {
  size?: number;
  wingUp?: boolean;
}

/**
 * Googly-eyed buzzing cartoon fly centered at (0, 0).
 */
export function ComedyFlySvg({ size = 46, wingUp = true }: ComedyFlySvgProps) {
  const height = Math.round(size * (40 / 52));
  const wingScaleY = wingUp ? 1 : 0.55;
  const leftRot = wingUp ? -28 : 22;
  const rightRot = wingUp ? 28 : -22;

  return (
    <Svg width={size} height={height} viewBox="-26 -22 52 40">
      {/* Tiny Legs */}
      <Path
        d="M -6 8 L -11 14 M 0 9 L 0 15 M 6 8 L 11 14"
        stroke="#1e1b4b"
        strokeWidth={1.6}
        strokeLinecap="round"
      />

      {/* Left & Right Translucent Wings */}
      <G transform={`translate(-5, -6) rotate(${leftRot}) scale(1, ${wingScaleY})`}>
        <G rotation={-18} origin="-11, -6">
          <Ellipse
            cx={-11}
            cy={-6}
            rx={12}
            ry={6}
            fill="#e0f2fe"
            fillOpacity={0.72}
            stroke="#7dd3fc"
            strokeWidth={1}
          />
        </G>
      </G>
      <G transform={`translate(5, -6) rotate(${rightRot}) scale(1, ${wingScaleY})`}>
        <G rotation={18} origin="11, -6">
          <Ellipse
            cx={11}
            cy={-6}
            rx={12}
            ry={6}
            fill="#e0f2fe"
            fillOpacity={0.72}
            stroke="#7dd3fc"
            strokeWidth={1}
          />
        </G>
      </G>

      {/* Striped Round Body */}
      <Ellipse cx={0} cy={2} rx={11} ry={9} fill="#312e81" stroke="#1e1b4b" strokeWidth={1.2} />
      <Path
        d="M -8 2 Q 0 5 8 2 M -7 6 Q 0 8 7 6"
        fill="none"
        stroke="#6366f1"
        strokeWidth={1.5}
        opacity={0.7}
      />

      {/* Googly Eyes */}
      <Circle cx={-4.8} cy={-3.5} r={4.6} fill="#ffffff" stroke="#1e1b4b" strokeWidth={1} />
      <Circle cx={4.8} cy={-3.5} r={4.6} fill="#ffffff" stroke="#1e1b4b" strokeWidth={1} />
      <Circle cx={-4} cy={-3.5} r={1.8} fill="#0f172a" />
      <Circle cx={4} cy={-3.5} r={1.8} fill="#0f172a" />
      <Circle cx={-4.7} cy={-4.3} r={0.7} fill="#ffffff" />
      <Circle cx={3.3} cy={-4.3} r={0.7} fill="#ffffff" />
    </Svg>
  );
}
