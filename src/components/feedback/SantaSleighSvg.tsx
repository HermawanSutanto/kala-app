import React, { useId } from 'react';
import Svg, {
  Circle,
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

interface SantaSleighSvgProps {
  width?: number;
  height?: number;
  armToss?: boolean;
  compact?: boolean;
}

/**
 * Native react-native-svg port of Santa's classic red sleigh, gold runners,
 * companion reindeer, and Rudolph with glowing red nose. Default facing right.
 */
export function SantaSleighSvg({
  width = 228,
  height = 84,
  armToss = false,
  compact = false,
}: SantaSleighSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const viewBox = compact ? '-58 -42 170 72' : '-112 -46 228 84';

  return (
    <Svg width={width} height={height} viewBox={viewBox}>
      <Defs>
        <LinearGradient id={`sleighRed-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#ef4444" />
          <Stop offset="55%" stopColor="#dc2626" />
          <Stop offset="100%" stopColor="#991b1b" />
        </LinearGradient>

        <LinearGradient id={`goldTrim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#fef08a" />
          <Stop offset="46%" stopColor="#f59e0b" />
          <Stop offset="100%" stopColor="#b45309" />
        </LinearGradient>

        <LinearGradient id={`reindeerCoat-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#b47446" />
          <Stop offset="100%" stopColor="#7c4724" />
        </LinearGradient>

        <LinearGradient id={`reindeerBackCoat-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#965b33" />
          <Stop offset="100%" stopColor="#633619" />
        </LinearGradient>

        <LinearGradient id={`sackGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#a16207" />
          <Stop offset="100%" stopColor="#713f12" />
        </LinearGradient>

        <RadialGradient id={`rudolphNoseGlow-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#ff2a2a" stopOpacity={0.92} />
          <Stop offset="50%" stopColor="#ef4444" stopOpacity={0.35} />
          <Stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* Golden Stardust Trail */}
      {!compact ? (
        <G>
          <Circle cx={-74} cy={14} r={2.2} fill="#fde047" opacity={0.88} />
          <Circle cx={-90} cy={6} r={1.6} fill="#fef08a" opacity={0.76} />
          <Circle cx={-104} cy={18} r={1.4} fill="#fbbf24" opacity={0.68} />
          <Circle cx={-84} cy={24} r={1.5} fill="#fde047" opacity={0.72} />
        </G>
      ) : null}

      {/* Companion Reindeer */}
      <G transform="translate(50, -10) scale(0.88)">
        <Path
          d="M -10 10 L -16 24"
          stroke="#633619"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Path
          d="M 10 10 L 18 22"
          stroke="#633619"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Ellipse cx={0} cy={4} rx={16} ry={8.5} fill={`url(#reindeerBackCoat-${uid})`} />
        <Path d="M 11 0 L 18 -11 L 24 -9 L 17 4 Z" fill={`url(#reindeerBackCoat-${uid})`} />
        <Ellipse cx={23} cy={-11} rx={7} ry={4.5} fill={`url(#reindeerBackCoat-${uid})`} />
        <Path
          d="M 20 -15 L 18 -24 M 19 -20 L 24 -23 M 22 -15 L 26 -22"
          stroke="#d6b48c"
          strokeWidth={1.4}
          strokeLinecap="round"
        />
        <Circle cx={30} cy={-11} r={1.8} fill="#1e293b" />
      </G>

      {/* Golden Reins */}
      <Path
        d="M 10 2 Q 36 10 68 -2"
        fill="none"
        stroke={`url(#goldTrim-${uid})`}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Path
        d="M 12 6 Q 42 15 86 2"
        fill="none"
        stroke={`url(#goldTrim-${uid})`}
        strokeWidth={1.5}
        strokeLinecap="round"
      />

      {/* Rudolph the Lead Reindeer */}
      <G transform="translate(76, 4)">
        <Path d="M -16 2 L -21 -2" stroke="#f8fafc" strokeWidth={2.6} strokeLinecap="round" />
        <Path d="M -10 8 L -17 24" stroke="#7c4724" strokeWidth={3.2} strokeLinecap="round" />
        <Path d="M 10 8 L 19 22" stroke="#7c4724" strokeWidth={3.2} strokeLinecap="round" />
        <Ellipse cx={0} cy={3} rx={17} ry={9} fill={`url(#reindeerCoat-${uid})`} />
        <Path
          d="M 11 -2 Q 15 4 13 9"
          fill="none"
          stroke="#dc2626"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <Circle cx={15} cy={6} r={2.2} fill="#fde047" />
        <Path d="M 11 -1 L 19 -12 L 25 -10 L 18 4 Z" fill={`url(#reindeerCoat-${uid})`} />
        <Ellipse cx={24} cy={-12} rx={7.5} ry={4.8} fill={`url(#reindeerCoat-${uid})`} />
        <Circle cx={24} cy={-13.5} r={1.2} fill="#0f172a" />
        <Path
          d="M 21 -16 L 18 -26 M 19.5 -21 L 25 -25 M 23 -16 L 28 -24"
          stroke="#e5c8a2"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Circle cx={32} cy={-12} r={8.5} fill={`url(#rudolphNoseGlow-${uid})`} />
        <Circle cx={32} cy={-12} r={3.4} fill="#ff2a2a" />
      </G>

      {/* Gift Sack & Presents */}
      <G transform="translate(-30, -8)">
        <G rotation={-12} origin="-9, -15">
          <Rect x={-16} y={-22} width={14} height={14} rx={2} fill="#10b981" />
          <Line x1={-9} y1={-22} x2={-9} y2={-8} stroke="#fde047" strokeWidth={2} />
        </G>
        <G rotation={10} origin="4, -17">
          <Rect x={-2} y={-24} width={13} height={13} rx={2} fill="#3b82f6" />
          <Line x1={4.5} y1={-24} x2={4.5} y2={-11} stroke="#f43f5e" strokeWidth={2} />
        </G>
        <Path
          d="M -20 -6 C -22 10 -16 18 0 18 C 14 18 18 8 14 -6 C 8 -14 -12 -14 -20 -6 Z"
          fill={`url(#sackGrad-${uid})`}
        />
        <Path
          d="M -14 -7 Q -3 -3 8 -7"
          fill="none"
          stroke="#fbbf24"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </G>

      {/* Santa Claus */}
      <G transform="translate(-4, -14)">
        {/* Waving / Throwing Arm */}
        <G rotation={armToss ? 42 : -10} origin="8, 3">
          <Path
            d="M 6 6 C 14 2 20 -6 22 -14"
            fill="none"
            stroke="#dc2626"
            strokeWidth={7.5}
            strokeLinecap="round"
          />
          <Circle cx={22} cy={-15} r={3.8} fill="#f8fafc" />
          <Circle cx={23.5} cy={-17.5} r={3.2} fill="#1e293b" />
        </G>

        {/* Red Coat & Gold Buckle Belt */}
        <Path d="M -14 18 C -16 4 -10 -2 0 -2 C 10 -2 15 4 14 18 Z" fill="#dc2626" />
        <Line x1={0} y1={-1} x2={0} y2={18} stroke="#f8fafc" strokeWidth={3.6} />
        <Rect x={-13} y={10} width={26} height={4} fill="#1e293b" />
        <Rect x={-3} y={9.5} width={6} height={5} rx={1} fill="#fbbf24" />

        {/* Cheerful Face & Beard */}
        <Circle cx={0} cy={-10} r={10.5} fill="#fed7aa" />
        <Circle cx={-5.5} cy={-9} r={2.2} fill="#fb7185" opacity={0.65} />
        <Circle cx={5.5} cy={-9} r={2.2} fill="#fb7185" opacity={0.65} />
        <Circle cx={-3.5} cy={-12} r={1.4} fill="#0f172a" />
        <Circle cx={3.5} cy={-12} r={1.4} fill="#0f172a" />
        <Path
          d="M -10 -8 C -11 2 -6 8 0 9 C 6 8 11 2 10 -8 C 6 -4 -6 -4 -10 -8 Z"
          fill="#ffffff"
        />
        <Path
          d="M -6 -7 Q -2 -9 0 -7 Q 2 -9 6 -7 Q 2 -4 0 -5 Q -2 -4 -6 -7 Z"
          fill="#f8fafc"
        />
        <Circle cx={0} cy={-9.5} r={2} fill="#f87171" />

        {/* Santa Hat */}
        <Path d="M -11 -16 C -10 -28 2 -30 14 -21 C 8 -19 6 -16 11 -16 Z" fill="#dc2626" />
        <Rect x={-12} y={-18} width={24} height={5} rx={2.5} fill="#ffffff" />
        <Circle cx={15} cy={-20} r={3.4} fill="#ffffff" />
      </G>

      {/* Classic Red Sleigh & Gold Runners */}
      <G>
        <Path
          d="M -52 26 L 26 26 C 38 26 44 18 40 10 C 37 5 31 6 31 11"
          fill="none"
          stroke={`url(#goldTrim-${uid})`}
          strokeWidth={3.6}
          strokeLinecap="round"
        />
        <Line x1={-34} y1={16} x2={-34} y2={26} stroke={`url(#goldTrim-${uid})`} strokeWidth={2.6} />
        <Line x1={12} y1={16} x2={12} y2={26} stroke={`url(#goldTrim-${uid})`} strokeWidth={2.6} />
        <Path
          d="M -52 -6 C -50 12 -42 18 -24 18 L 16 18 C 28 18 34 8 30 -2 C 26 -6 18 -4 14 2 L -24 2 C -36 2 -42 -10 -52 -6 Z"
          fill={`url(#sleighRed-${uid})`}
          stroke={`url(#goldTrim-${uid})`}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Path
          d="M -38 10 Q -20 4 -4 11 Q 10 16 22 8"
          fill="none"
          stroke="#fef08a"
          strokeWidth={1.6}
          strokeLinecap="round"
          opacity={0.85}
        />
      </G>
    </Svg>
  );
}

interface SantaGiftBoxSvgProps {
  size?: number;
}

/**
 * Rich crimson and golden satin ribbon Christmas gift box centered at (0, 0).
 */
export function SantaGiftBoxSvg({ size = 120 }: SantaGiftBoxSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  return (
    <Svg width={size} height={size} viewBox="-60 -60 120 120">
      <Defs>
        <RadialGradient id={`giftAura-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#fef08a" stopOpacity={0.65} />
          <Stop offset="55%" stopColor="#fbbf24" stopOpacity={0.22} />
          <Stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
        </RadialGradient>

        <LinearGradient id={`giftBody-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#ef4444" />
          <Stop offset="52%" stopColor="#dc2626" />
          <Stop offset="100%" stopColor="#881337" />
        </LinearGradient>

        <LinearGradient id={`giftLid-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#f87171" />
          <Stop offset="50%" stopColor="#dc2626" />
          <Stop offset="100%" stopColor="#991b1b" />
        </LinearGradient>

        <LinearGradient id={`goldRibbonV-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#d97706" />
          <Stop offset="35%" stopColor="#fef08a" />
          <Stop offset="65%" stopColor="#fbbf24" />
          <Stop offset="100%" stopColor="#b45309" />
        </LinearGradient>

        <LinearGradient id={`goldRibbonH-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#fef08a" />
          <Stop offset="50%" stopColor="#f59e0b" />
          <Stop offset="100%" stopColor="#b45309" />
        </LinearGradient>

        <LinearGradient id={`bowGold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#fef08a" />
          <Stop offset="46%" stopColor="#f59e0b" />
          <Stop offset="100%" stopColor="#b45309" />
        </LinearGradient>
      </Defs>

      {/* Warm Golden Aura */}
      <Circle cx={0} cy={0} r={56} fill={`url(#giftAura-${uid})`} />

      {/* Gift Box Body */}
      <Rect x={-32} y={-24} width={64} height={58} rx={5} fill={`url(#giftBody-${uid})`} />

      {/* Subtle Star Polka Dots */}
      <G fill="#fef08a" opacity={0.28}>
        <Circle cx={-18} cy={-4} r={2} />
        <Circle cx={18} cy={-6} r={2} />
        <Circle cx={-16} cy={20} r={2.2} />
        <Circle cx={19} cy={18} r={2.2} />
      </G>

      {/* Shadow Beneath Lid */}
      <Rect x={-32} y={-12} width={64} height={5} fill="#4c0519" opacity={0.35} />

      {/* Horizontal & Vertical Golden Satin Ribbons */}
      <Rect x={-32} y={2} width={64} height={10} fill={`url(#goldRibbonH-${uid})`} />
      <Rect x={-6} y={-24} width={12} height={58} fill={`url(#goldRibbonV-${uid})`} />

      {/* Slightly Wider Gift Box Lid */}
      <Rect
        x={-36}
        y={-30}
        width={72}
        height={17}
        rx={4}
        fill={`url(#giftLid-${uid})`}
        stroke="#f87171"
        strokeWidth={0.8}
        strokeOpacity={0.5}
      />
      <Rect x={-6} y={-30} width={12} height={17} fill={`url(#goldRibbonV-${uid})`} />

      {/* Layered Golden Bow */}
      <G transform="translate(0, -30)">
        <Path d="M -3 0 L -18 14 L -11 16 L -1 3 Z" fill="#d97706" />
        <Path d="M 3 0 L 18 14 L 11 16 L 1 3 Z" fill="#d97706" />
        <Path
          d="M 0 0 C -12 -18 -30 -16 -26 -2 C -23 7 -10 5 0 0 Z"
          fill={`url(#bowGold-${uid})`}
          stroke="#fef08a"
          strokeWidth={0.8}
        />
        <Path
          d="M 0 0 C 12 -18 30 -16 26 -2 C 23 7 10 5 0 0 Z"
          fill={`url(#bowGold-${uid})`}
          stroke="#fef08a"
          strokeWidth={0.8}
        />
        <Path d="M 0 0 C -7 -12 -18 -10 -15 -2 C -13 3 -6 2 0 0 Z" fill="#b45309" opacity={0.55} />
        <Path d="M 0 0 C 7 -12 18 -10 15 -2 C 13 3 6 2 0 0 Z" fill="#b45309" opacity={0.55} />
        <Rect
          x={-5.5}
          y={-5}
          width={11}
          height={9}
          rx={3.5}
          fill="#fef08a"
          stroke="#d97706"
          strokeWidth={1}
        />
      </G>
    </Svg>
  );
}
