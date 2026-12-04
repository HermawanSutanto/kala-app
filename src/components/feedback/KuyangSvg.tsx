import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';

export type KuyangExpressionMode = 'roam' | 'zoom';

interface KuyangSvgProps {
  size?: number;
  mode?: KuyangExpressionMode;
  showGlow?: boolean;
  centeredPivot?: boolean;
}

/**
 * Native react-native-svg port of Kuyang folklore character artwork
 * using radial/linear gradients instead of SVG blur filters for Android Fabric safety.
 */
export function KuyangSvg({
  size = 44,
  mode = 'roam',
  showGlow = true,
  centeredPivot = false,
}: KuyangSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const viewBox = centeredPivot ? '-82 -144 164 288' : '-60 -42 120 186';
  const height = centeredPivot
    ? Math.round(size * (288 / 164))
    : Math.round(size * (186 / 120));

  const isZoom = mode === 'zoom';

  return (
    <Svg width={size} height={height} viewBox={viewBox}>
      <Defs>
        <RadialGradient id={`kuyangAura-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#ff3b30" stopOpacity={isZoom ? 0.8 : 0.62} />
          <Stop offset="42%" stopColor="#e11d48" stopOpacity={isZoom ? 0.45 : 0.34} />
          <Stop offset="75%" stopColor="#9f1239" stopOpacity={0.12} />
          <Stop offset="100%" stopColor="#4c0519" stopOpacity={0} />
        </RadialGradient>

        <RadialGradient id={`organHalo-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#f43f5e" stopOpacity={0.5} />
          <Stop offset="55%" stopColor="#e11d48" stopOpacity={0.18} />
          <Stop offset="100%" stopColor="#881337" stopOpacity={0} />
        </RadialGradient>

        <RadialGradient id={`eyeGlow-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#ff2a55" stopOpacity={0.9} />
          <Stop offset="45%" stopColor="#ff2a55" stopOpacity={0.38} />
          <Stop offset="100%" stopColor="#ff2a55" stopOpacity={0} />
        </RadialGradient>

        <LinearGradient id={`faceGrad-${uid}`} x1="0.25" y1="0" x2="0.75" y2="1">
          <Stop offset="0%" stopColor="#e2e8f0" />
          <Stop offset="55%" stopColor="#cbd5e1" />
          <Stop offset="100%" stopColor="#94a3b8" />
        </LinearGradient>

        <LinearGradient id={`hairGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#18121e" />
          <Stop offset="65%" stopColor="#0b0710" />
          <Stop offset="100%" stopColor="#220c18" />
        </LinearGradient>

        <LinearGradient id={`rimLightGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#ffe4e6" stopOpacity={0.88} />
          <Stop offset="60%" stopColor="#fda4af" stopOpacity={0.32} />
          <Stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
        </LinearGradient>

        <LinearGradient id={`organGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#881337" />
          <Stop offset="50%" stopColor="#be123c" />
          <Stop offset="100%" stopColor="#f43f5e" stopOpacity={0.5} />
        </LinearGradient>

        <LinearGradient id={`tendrilGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#fb7185" stopOpacity={0.95} />
          <Stop offset="55%" stopColor="#e11d48" stopOpacity={0.7} />
          <Stop offset="100%" stopColor="#fb923c" stopOpacity={0.1} />
        </LinearGradient>

        <RadialGradient id={`eyeSocketGrad-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#050208" stopOpacity={1} />
          <Stop offset="75%" stopColor="#1a0814" stopOpacity={0.96} />
          <Stop offset="100%" stopColor="#4c1d2e" stopOpacity={0.35} />
        </RadialGradient>
      </Defs>

      {/* Mystical Red Aura */}
      {showGlow ? (
        <Circle
          cx={0}
          cy={20}
          r={isZoom ? 80 : 72}
          fill={`url(#kuyangAura-${uid})`}
          opacity={isZoom ? 1 : 0.78}
        />
      ) : null}

      {/* Flowing Back Hair */}
      <Path
        d="M -2 -34 C -28 -34 -44 -12 -46 20 C -48 48 -54 74 -42 98 C -34 80 -32 58 -26 42 C -22 64 -26 84 -18 102 C -12 78 -10 50 -8 24 Z"
        fill={`url(#hairGrad-${uid})`}
      />
      <Path
        d="M 2 -34 C 28 -34 44 -12 46 20 C 48 48 54 74 42 98 C 34 80 32 58 26 42 C 22 64 26 84 18 102 C 12 78 10 50 8 24 Z"
        fill={`url(#hairGrad-${uid})`}
      />

      {/* Glowing Stylized Organs & Tendrils */}
      <G>
        {showGlow ? <Circle cx={0} cy={66} r={34} fill={`url(#organHalo-${uid})`} /> : null}

        {/* Neck & Trachea */}
        <Path d="M -8 28 L -7 44 L 7 44 L 8 28 Z" fill="#4c0519" />
        <Path
          d="M -4 34 L 4 34 M -4 38 L 4 38 M -4 42 L 4 42"
          stroke="#fda4af"
          strokeWidth={1}
          strokeOpacity={0.45}
        />

        {/* Stylized Lungs & Heart */}
        <Path
          d="M -5 44 C -22 44 -28 62 -20 76 C -14 84 -6 78 -4 66 Z"
          fill={`url(#organGrad-${uid})`}
          opacity={0.88}
        />
        <Path
          d="M 5 44 C 22 44 28 62 20 76 C 14 84 6 78 4 66 Z"
          fill={`url(#organGrad-${uid})`}
          opacity={0.88}
        />
        <Path
          d="M 0 50 C -9 46 -13 58 -7 68 C -3 74 0 78 0 78 C 0 78 3 74 7 68 C 13 58 9 46 0 50 Z"
          fill="#f43f5e"
        />

        {/* Flowing Tendrils */}
        <Path
          d="M -16 74 C -22 92 -12 106 -18 126"
          fill="none"
          stroke={`url(#tendrilGrad-${uid})`}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        <Path
          d="M -6 76 C -10 96 -2 114 -8 136"
          fill="none"
          stroke={`url(#tendrilGrad-${uid})`}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <Path
          d="M 0 78 C 4 98 -4 118 2 142"
          fill="none"
          stroke={`url(#tendrilGrad-${uid})`}
          strokeWidth={3.4}
          strokeLinecap="round"
        />
        <Path
          d="M 8 76 C 14 94 6 112 12 132"
          fill="none"
          stroke={`url(#tendrilGrad-${uid})`}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Path
          d="M 16 74 C 24 90 16 106 20 124"
          fill="none"
          stroke={`url(#tendrilGrad-${uid})`}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </G>

      {/* Pale Face Centered at Eyes (0, 0) */}
      <G>
        <Path
          d="M 0 -32 C -22 -32 -30 -14 -28 6 C -26 22 -14 34 0 36 C 14 34 26 22 28 6 C 30 -14 22 -32 0 -32 Z"
          fill={`url(#faceGrad-${uid})`}
        />

        {/* Cheek & Chin Shadows */}
        <Path
          d="M -26 8 C -22 22 -12 31 -2 33 C -10 26 -17 18 -20 8 Z"
          fill="#64748b"
          opacity={0.35}
        />
        <Path
          d="M 26 8 C 22 22 12 31 2 33 C 10 26 17 18 20 8 Z"
          fill="#64748b"
          opacity={0.35}
        />

        {/* Moon Rim-Light */}
        <Path
          d="M -2 -31 C -20 -30 -28 -14 -27 4"
          fill="none"
          stroke={`url(#rimLightGrad-${uid})`}
          strokeWidth={2}
          strokeLinecap="round"
        />

        {/* Dark Eye Sockets */}
        <Ellipse cx={-13} cy={0} rx={7.6} ry={5.6} fill={`url(#eyeSocketGrad-${uid})`} />
        <Ellipse cx={13} cy={0} rx={7.6} ry={5.6} fill={`url(#eyeSocketGrad-${uid})`} />

        {/* Glowing Red Pupils */}
        <G>
          {showGlow ? (
            <>
              <Circle cx={-13} cy={0} r={isZoom ? 7.2 : 5.6} fill={`url(#eyeGlow-${uid})`} />
              <Circle cx={13} cy={0} r={isZoom ? 7.2 : 5.6} fill={`url(#eyeGlow-${uid})`} />
            </>
          ) : null}
          <Circle cx={-13} cy={0} r={isZoom ? 3.4 : 2.8} fill="#ff2a55" />
          <Circle cx={-13.9} cy={-1.2} r={1.0} fill="#ffffff" />
          <Circle cx={13} cy={0} r={isZoom ? 3.4 : 2.8} fill="#ff2a55" />
          <Circle cx={12.1} cy={-1.2} r={1.0} fill="#ffffff" />
        </G>

        {/* Sharp Eyebrows */}
        <G
          transform={isZoom ? 'translate(0, 2.4)' : undefined}
          fill="none"
          stroke="#18121e"
          strokeWidth={isZoom ? 2.6 : 2.2}
          strokeLinecap="round"
        >
          <Path d="M -21 -8 Q -13 -10 -5 -5" />
          <Path d="M 21 -8 Q 13 -10 5 -5" />
        </G>

        {/* Subtle Nose */}
        <Path
          d="M 0 2 L -1.5 10 Q 0 11.5 1.5 10"
          fill="none"
          stroke="#64748b"
          strokeWidth={1.3}
          strokeLinecap="round"
          opacity={0.65}
        />

        {/* Mouth Expression */}
        {isZoom ? (
          <G>
            <Path
              d="M -13 15 Q 0 11 13 15 C 14 27 8 33 0 33 C -8 33 -14 27 -13 15 Z"
              fill="#1a0208"
              stroke="#be123c"
              strokeWidth={1.2}
            />
            <Polygon points="-9,15 -6,23 -3,15" fill="#f8fafc" />
            <Polygon points="9,15 6,23 3,15" fill="#f8fafc" />
            <Polygon points="-7,30 -5,24 -3,30" fill="#e2e8f0" />
            <Polygon points="7,30 5,24 3,30" fill="#e2e8f0" />
          </G>
        ) : (
          <Path
            d="M -11 18 Q 0 24 11 18 Q 0 21 -11 18 Z"
            fill="#4c0519"
            stroke="#18121e"
            strokeWidth={0.9}
          />
        )}

        {/* Front Hair Frame & Wispy Bangs */}
        <Path
          d="M 0 -36 C -26 -36 -36 -16 -34 14 C -31 2 -28 -10 -24 -18 C -16 -24 -8 -26 0 -22 C 8 -26 16 -24 24 -18 C 28 -10 31 2 34 14 C 36 -16 26 -36 0 -36 Z"
          fill={`url(#hairGrad-${uid})`}
        />
        <Path
          d="M -10 -26 Q -12 -14 -8 -7 M 0 -24 Q 2 -12 0 -6 M 10 -26 Q 13 -14 9 -7"
          fill="none"
          stroke="#0b0710"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </G>
    </Svg>
  );
}
