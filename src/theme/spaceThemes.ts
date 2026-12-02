import type { SpaceThemePreset, ThemePresetId } from '@/types/domain.types';

export const THEME_PRESETS: SpaceThemePreset[] = [
  {
    id: 'terracotta',
    name: 'Terracotta',
    accent: '#C85A4B',
    tint: '#FCECE9',
    tintInk: '#963B2F',
    ring: 'rgba(200, 90, 75, 0.28)',
    washA: 'rgba(200, 90, 75, 0.16)',
    washB: 'rgba(232, 168, 138, 0.16)',
  },
  {
    id: 'pine',
    name: 'Pine',
    accent: '#2A7B5C',
    tint: '#E6F4EE',
    tintInk: '#1D5A42',
    ring: 'rgba(42, 123, 92, 0.28)',
    washA: 'rgba(42, 123, 92, 0.16)',
    washB: 'rgba(116, 189, 158, 0.16)',
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    accent: '#3B5BDB',
    tint: '#EBF0FF',
    tintInk: '#263FA8',
    ring: 'rgba(59, 91, 219, 0.28)',
    washA: 'rgba(59, 91, 219, 0.16)',
    washB: 'rgba(130, 158, 240, 0.16)',
  },
  {
    id: 'ochre',
    name: 'Ochre',
    accent: '#B86B1A',
    tint: '#FDF1E2',
    tintInk: '#854B0D',
    ring: 'rgba(184, 107, 26, 0.28)',
    washA: 'rgba(184, 107, 26, 0.16)',
    washB: 'rgba(232, 180, 114, 0.16)',
  },
];

export function getSpaceThemePreset(themeId: ThemePresetId): SpaceThemePreset {
  const found = THEME_PRESETS.find((t) => t.id === themeId);
  return found ?? THEME_PRESETS[0]!;
}
