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

export type GhostExpressionMode = 'smile' | 'surprised';

interface CuteGhostSvgProps {
  size: number;
  mode?: GhostExpressionMode;
  blinking?: boolean;
  showGlow?: boolean;
}

/**
 * Vector artwork for the decorative Cute Ghost character (native SVG, 60fps-ready).
 */
export function CuteGhostSvg({
  size,
  mode = 'smile',
  blinking = false,
  showGlow = true,
}: CuteGhostSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const eyeScale = mode === 'surprised' ? 1.2 : 1;

  return (
    <Svg width={size} height={size} viewBox="-75 -75 150 150">
      <Defs>
        <RadialGradient id={`ghostAura-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#bae6fd" stopOpacity="0.58" />
          <Stop offset="62%" stopColor="#93c5fd" stopOpacity="0.2" />
          <Stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id={`ghostBody-${uid}`} x1="25%" y1="0%" x2="75%" y2="100%">
          <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.99" />
          <Stop offset="65%" stopColor="#eef6ff" stopOpacity="0.96" />
          <Stop offset="100%" stopColor="#cfe6ff" stopOpacity="0.92" />
        </LinearGradient>
      </Defs>

      {showGlow ? <Circle cx="0" cy="0" r="70" fill={`url(#ghostAura-${uid})`} /> : null}

      {/* Left tiny arm */}
      <G transform="translate(-38, 8) rotate(-8)">
        <Ellipse cx="-8" cy="0" rx="13" ry="8" fill="#eef6ff" />
      </G>

      {/* Right tiny arm */}
      <G transform="translate(38, 8) rotate(8)">
        <Ellipse cx="8" cy="0" rx="13" ry="8" fill="#eef6ff" />
      </G>

      {/* Rounded plump body with wavy bottom */}
      <Path
        d="M 0 -58 C 31 -58, 46 -32, 46 8 L 46 42 C 46 53, 35 55, 29 45 C 24 37, 18 37, 14 46 C 9 56, -9 56, -14 46 C -18 37, -24 37, -29 45 C -35 55, -46 53, -46 42 L -46 8 C -46 -32, -31 -58, 0 -58 Z"
        fill={`url(#ghostBody-${uid})`}
      />

      {/* Soft head highlight */}
      <Ellipse
        cx="-14"
        cy="-37"
        rx="10"
        ry="5"
        transform="rotate(-24 -14 -37)"
        fill="#ffffff"
        opacity="0.88"
      />

      {/* Rosy cheeks */}
      <Ellipse cx="-26" cy="2" rx="7.5" ry="4.5" fill="#ff9ec4" opacity="0.72" />
      <Ellipse cx="26" cy="2" rx="7.5" ry="4.5" fill="#ff9ec4" opacity="0.72" />

      {/* Left eye */}
      <G transform={`translate(-20, -14) scale(${eyeScale}, ${blinking ? 0.1 : eyeScale})`}>
        <Ellipse cx="0" cy="0" rx="7.5" ry="9.5" fill="#1a1635" />
        {!blinking ? (
          <>
            <Circle cx="-2.5" cy="-3.2" r="2.6" fill="#ffffff" />
            <Circle cx="2.2" cy="2.5" r="1.1" fill="#ffffff" opacity="0.92" />
          </>
        ) : null}
      </G>

      {/* Right eye */}
      <G transform={`translate(20, -14) scale(${eyeScale}, ${blinking ? 0.1 : eyeScale})`}>
        <Ellipse cx="0" cy="0" rx="7.5" ry="9.5" fill="#1a1635" />
        {!blinking ? (
          <>
            <Circle cx="-2.5" cy="-3.2" r="2.6" fill="#ffffff" />
            <Circle cx="2.2" cy="2.5" r="1.1" fill="#ffffff" opacity="0.92" />
          </>
        ) : null}
      </G>

      {/* Mouth expression */}
      <G transform="translate(0, 6)">
        {mode === 'surprised' ? (
          <Ellipse cx="0" cy="1" rx="4.8" ry="6" fill="#2a2344" />
        ) : (
          <Path
            d="M -6 -1 Q 0 5 6 -1"
            fill="none"
            stroke="#2a2344"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        )}
      </G>
    </Svg>
  );
}
