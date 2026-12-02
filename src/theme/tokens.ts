export interface SurfaceColors {
  bg: string;
  ink: string;
  secondary: string;
  tertiary: string;
  separator: string;
  glassSurface: string;
  glassSurfaceStrong: string;
  glassCard: string;
  glassPillActive: string;
  glassBorder: string;
  glassRimTop: string;
  sheetBg: string;
  inputBg: string;
  pillMutedBg: string;
  emptyCellBg: string;
  overlayBackdrop: string;
  tabCapsuleBg: string;
  tabLensBg: string;
  specialGold: string;
  specialBadgeBg: string;
  fadeStart: string;
  fadeMid: string;
  fadeEnd: string;
  shadowColor: string;
}

export const LIGHT_COLORS: SurfaceColors = {
  bg: '#F3F2F0',
  ink: '#161618',
  secondary: '#5E5E64',
  tertiary: '#84848A',
  separator: 'rgba(22, 22, 24, 0.08)',
  glassSurface: 'rgba(255, 255, 255, 0.78)',
  glassSurfaceStrong: 'rgba(255, 255, 255, 0.90)',
  glassCard: 'rgba(255, 255, 255, 0.84)',
  glassPillActive: 'rgba(255, 255, 255, 0.96)',
  glassBorder: 'rgba(255, 255, 255, 0.88)',
  glassRimTop: 'rgba(255, 255, 255, 0.95)',
  sheetBg: 'rgba(250, 250, 252, 0.95)',
  inputBg: 'rgba(255, 255, 255, 0.86)',
  pillMutedBg: 'rgba(118, 118, 128, 0.12)',
  emptyCellBg: 'rgba(120, 120, 128, 0.09)',
  overlayBackdrop: 'rgba(10, 10, 14, 0.38)',
  tabCapsuleBg: 'rgba(255, 255, 255, 0.82)',
  tabLensBg: 'rgba(255, 255, 255, 0.96)',
  specialGold: '#FF9F1C',
  specialBadgeBg: '#FFF9EB',
  fadeStart: 'rgba(243, 242, 240, 0)',
  fadeMid: 'rgba(243, 242, 240, 0.76)',
  fadeEnd: 'rgba(243, 242, 240, 0.96)',
  shadowColor: '#121216',
};

export const DARK_COLORS: SurfaceColors = {
  bg: '#0A0A0C',
  ink: '#F5F5F7',
  secondary: '#AEAEB2',
  tertiary: '#7E7E85',
  separator: 'rgba(255, 255, 255, 0.10)',
  glassSurface: 'rgba(34, 34, 38, 0.78)',
  glassSurfaceStrong: 'rgba(42, 42, 48, 0.90)',
  glassCard: 'rgba(28, 28, 32, 0.84)',
  glassPillActive: 'rgba(255, 255, 255, 0.16)',
  glassBorder: 'rgba(255, 255, 255, 0.18)',
  glassRimTop: 'rgba(255, 255, 255, 0.28)',
  sheetBg: 'rgba(26, 26, 30, 0.95)',
  inputBg: 'rgba(44, 44, 48, 0.86)',
  pillMutedBg: 'rgba(120, 120, 128, 0.28)',
  emptyCellBg: 'rgba(255, 255, 255, 0.07)',
  overlayBackdrop: 'rgba(0, 0, 0, 0.56)',
  tabCapsuleBg: 'rgba(34, 34, 38, 0.82)',
  tabLensBg: 'rgba(255, 255, 255, 0.16)',
  specialGold: '#FFB703',
  specialBadgeBg: '#2A2210',
  fadeStart: 'rgba(10, 10, 12, 0)',
  fadeMid: 'rgba(10, 10, 12, 0.76)',
  fadeEnd: 'rgba(10, 10, 12, 0.96)',
  shadowColor: '#000000',
};

export const RADIUS = {
  cell: 15,
  polaroid: 7,
  film: 4,
  archiveTile: 18,
  pinThumb: 14,
  card: 22,
  calendarCard: 26,
  stackCard: 28,
  sheet: 34,
  pill: 999,
} as const;

export const FONT_FAMILY = {
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;
