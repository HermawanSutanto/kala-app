import React, { useId } from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

interface AstronautSvgProps {
  size?: number;
  waveRight?: boolean;
  centeredPivot?: boolean;
  showThruster?: boolean;
}

/**
 * Native react-native-svg port of the zero-G Astronaut artwork centered around the reflective visor (0, 0).
 */
export function AstronautSvg({
  size = 44,
  waveRight = false,
  centeredPivot = false,
  showThruster = true,
}: AstronautSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const viewBox = centeredPivot ? '-64 -160 128 320' : '-60 -42 120 202';
  const height = centeredPivot
    ? Math.round(size * (320 / 128))
    : Math.round(size * (202 / 120));

  return (
    <Svg width={size} height={height} viewBox={viewBox}>
      <Defs>
        <ClipPath id={`visorClip-${uid}`}>
          <Path d="M 0 -18 C -17 -18 -25 -9 -24 3 C -23 13 -14 19 0 19 C 14 19 23 13 24 3 C 25 -9 17 -18 0 -18 Z" />
        </ClipPath>

        <LinearGradient id={`suitWhite-${uid}`} x1="0.15" y1="0" x2="0.85" y2="1">
          <Stop offset="0%" stopColor="#ffffff" />
          <Stop offset="52%" stopColor="#e2e8f0" />
          <Stop offset="100%" stopColor="#94a3b8" />
        </LinearGradient>

        <LinearGradient id={`plss-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#cbd5e1" />
          <Stop offset="55%" stopColor="#94a3b8" />
          <Stop offset="100%" stopColor="#475569" />
        </LinearGradient>

        <LinearGradient id={`neckRing-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#475569" />
          <Stop offset="35%" stopColor="#cbd5e1" />
          <Stop offset="65%" stopColor="#94a3b8" />
          <Stop offset="100%" stopColor="#334155" />
        </LinearGradient>

        <RadialGradient id={`visor-${uid}`} cx="36%" cy="30%" r="72%">
          <Stop offset="0%" stopColor="#38bdf8" />
          <Stop offset="28%" stopColor="#1d4ed8" />
          <Stop offset="62%" stopColor="#1e1b4b" />
          <Stop offset="88%" stopColor="#92400e" />
          <Stop offset="100%" stopColor="#f59e0b" />
        </RadialGradient>

        <RadialGradient id={`thruster-${uid}`} cx="50%" cy="20%" r="75%">
          <Stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
          <Stop offset="45%" stopColor="#38bdf8" stopOpacity={0.6} />
          <Stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
        </RadialGradient>

        <RadialGradient id={`cyanLedGlow-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#38bdf8" stopOpacity={0.9} />
          <Stop offset="55%" stopColor="#38bdf8" stopOpacity={0.35} />
          <Stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* Cyan Thruster Puffs */}
      {showThruster ? (
        <G>
          <Ellipse cx={-24} cy={96} rx={6} ry={14} fill={`url(#thruster-${uid})`} />
          <Ellipse cx={24} cy={96} rx={6} ry={14} fill={`url(#thruster-${uid})`} />
        </G>
      ) : null}

      {/* PLSS Life-Support Backpack */}
      <Rect
        x={-34}
        y={24}
        width={68}
        height={68}
        rx={12}
        fill={`url(#plss-${uid})`}
        stroke="#475569"
        strokeWidth={1.4}
      />
      <Rect x={-27} y={32} width={12} height={52} rx={4} fill="#64748b" opacity={0.45} />
      <Rect x={15} y={32} width={12} height={52} rx={4} fill="#64748b" opacity={0.45} />

      {/* Helmet Antenna */}
      <G>
        <Line
          x1={30}
          y1={-6}
          x2={36}
          y2={-34}
          stroke="#94a3b8"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Circle cx={36} cy={-35} r={7} fill={`url(#cyanLedGlow-${uid})`} />
        <Circle cx={36} cy={-35} r={3} fill="#38bdf8" />
      </G>

      {/* Left Leg & Boot */}
      <G>
        <Path
          d="M -20 88 C -24 108 -26 126 -24 142 L -6 142 C -5 126 -6 108 -6 88 Z"
          fill={`url(#suitWhite-${uid})`}
        />
        <Path d="M -24 114 Q -15 117 -6 114" fill="none" stroke="#94a3b8" strokeWidth={2} />
        <Path
          d="M -26 138 L -5 138 C -4 146 -6 152 -16 152 C -26 152 -30 148 -26 138 Z"
          fill="#475569"
        />
        <Rect x={-26} y={136} width={21} height={4} rx={1.5} fill="#f97316" />
      </G>

      {/* Right Leg & Boot */}
      <G>
        <Path
          d="M 6 88 C 6 108 5 126 6 142 L 24 142 C 26 126 24 108 20 88 Z"
          fill={`url(#suitWhite-${uid})`}
        />
        <Path d="M 6 114 Q 15 117 24 114" fill="none" stroke="#94a3b8" strokeWidth={2} />
        <Path
          d="M 5 138 L 26 138 C 30 148 26 152 16 152 C 6 152 4 146 5 138 Z"
          fill="#475569"
        />
        <Rect x={5} y={136} width={21} height={4} rx={1.5} fill="#f97316" />
      </G>

      {/* Left Arm */}
      <G>
        <Path
          d="M -26 38 C -42 46 -50 64 -44 82 C -41 88 -32 86 -31 78 C -33 66 -28 56 -22 50 Z"
          fill={`url(#suitWhite-${uid})`}
        />
        <Path
          d="M -42 66 L -31 62"
          stroke="#38bdf8"
          strokeWidth={2.8}
          strokeLinecap="round"
        />
        <Circle cx={-38} cy={84} r={7.5} fill="#475569" />
      </G>

      {/* Right Waving Arm */}
      <G rotation={waveRight ? -28 : 0} origin="26, 36">
        <Path
          d="M 26 38 C 42 42 52 32 54 14 C 55 8 46 6 43 13 C 41 24 34 30 22 30 Z"
          fill={`url(#suitWhite-${uid})`}
        />
        <Path
          d="M 41 26 L 51 22"
          stroke="#f97316"
          strokeWidth={2.8}
          strokeLinecap="round"
        />
        <Circle cx={49} cy={11} r={7.5} fill="#475569" />
      </G>

      {/* Torso */}
      <Path
        d="M -26 30 C -28 52 -27 74 -24 92 C -12 96 12 96 24 92 C 27 74 28 52 26 30 Z"
        fill={`url(#suitWhite-${uid})`}
      />

      {/* Belt & Mission Stripes */}
      <Rect x={-25} y={76} width={50} height={7} rx={3} fill="#334155" />
      <Rect x={-6} y={75} width={12} height={9} rx={2} fill="#94a3b8" />
      <Path
        d="M -25 40 L -18 40 M 18 40 L 25 40"
        stroke="#f97316"
        strokeWidth={3.2}
        strokeLinecap="round"
      />

      {/* Chest Control Unit */}
      <Rect
        x={-15}
        y={42}
        width={30}
        height={24}
        rx={5}
        fill="#1e293b"
        stroke="#94a3b8"
        strokeWidth={1.4}
      />
      <Rect x={-10} y={47} width={12} height={6} rx={1.5} fill="#0f172a" />
      <Circle cx={-6} cy={59} r={2.3} fill="#22c55e" />
      <Circle cx={1} cy={59} r={2.3} fill="#38bdf8" />
      <Circle cx={8} cy={59} r={2.3} fill="#fbbf24" />

      {/* Metallic Neck Ring */}
      <Rect
        x={-22}
        y={25}
        width={44}
        height={9}
        rx={4.5}
        fill={`url(#neckRing-${uid})`}
        stroke="#475569"
        strokeWidth={1}
      />

      {/* Helmet & Reflective Visor Centered Precisely at (0, 0) */}
      <G>
        <Circle
          cx={0}
          cy={0}
          r={32}
          fill={`url(#suitWhite-${uid})`}
          stroke="#cbd5e1"
          strokeWidth={1.2}
        />
        <Path
          d="M -26 -14 A 30 30 0 0 1 12 -28"
          fill="none"
          stroke="#ffffff"
          strokeWidth={2.4}
          strokeLinecap="round"
          opacity={0.85}
        />
        <Rect x={-35} y={-8} width={5} height={16} rx={2.5} fill="#64748b" />
        <Rect x={30} y={-8} width={5} height={16} rx={2.5} fill="#64748b" />

        <Path
          d="M 0 -18 C -17 -18 -25 -9 -24 3 C -23 13 -14 19 0 19 C 14 19 23 13 24 3 C 25 -9 17 -18 0 -18 Z"
          fill={`url(#visor-${uid})`}
          stroke="#334155"
          strokeWidth={2}
        />

        {/* Reflected Stars Inside Visor */}
        <G fill="#ffffff" opacity={0.75}>
          <Circle cx={-11} cy={-6} r={1.2} />
          <Circle cx={9} cy={-9} r={1.0} />
          <Circle cx={13} cy={2} r={1.1} />
          <Circle cx={-6} cy={7} r={0.9} />
        </G>

        {/* Specular Reflection Arcs */}
        <Path
          d="M -18 -5 C -15 -13 -6 -15 4 -14"
          fill="none"
          stroke="#ffffff"
          strokeWidth={3.2}
          strokeLinecap="round"
          opacity={0.72}
        />
        <Path
          d="M -17 4 C -15 9 -10 12 -5 13"
          fill="none"
          stroke="#38bdf8"
          strokeWidth={1.8}
          strokeLinecap="round"
          opacity={0.5}
        />

        {/* Soft Clipped Diagonal Visor Highlight */}
        <G clipPath={`url(#visorClip-${uid})`}>
          <Path
            d="M -8 -24 L 6 -24 L -12 24 L -26 24 Z"
            fill="#ffffff"
            opacity={waveRight ? 0.3 : 0.14}
          />
        </G>
      </G>
    </Svg>
  );
}
