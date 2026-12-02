import { useAppStore } from '@/store/useAppStore';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { DARK_COLORS, FONT_FAMILY, LIGHT_COLORS, RADIUS } from '@/theme/tokens';
import type { ThemePresetId } from '@/types/domain.types';

export function useAppTheme(overrideThemeId?: ThemePresetId) {
  const darkMode = useAppStore((s) => s.darkMode);
  const activeSpace = useAppStore((s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]);

  const colors = darkMode ? DARK_COLORS : LIGHT_COLORS;
  const resolvedThemeId = overrideThemeId ?? activeSpace?.themeId ?? 'terracotta';
  const spaceTheme = getSpaceThemePreset(resolvedThemeId);

  return {
    darkMode,
    colors,
    spaceTheme,
    radius: RADIUS,
    fonts: FONT_FAMILY,
  };
}
