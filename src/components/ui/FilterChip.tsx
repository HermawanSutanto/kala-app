import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useAppTheme } from '@/theme/useAppTheme';

interface FilterChipProps {
  label: string;
  active?: boolean;
  onPress: () => void;
  compact?: boolean;
}

export function FilterChip({ label, active = false, onPress, compact = false }: FilterChipProps) {
  const { colors, spaceTheme, fonts } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        compact && styles.chipCompact,
        {
          backgroundColor: active ? spaceTheme.accent : colors.glassSurface,
          borderColor: active ? 'rgba(255, 255, 255, 0.35)' : colors.glassBorder,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          compact && styles.labelCompact,
          {
            color: active ? '#FFFFFF' : colors.secondary,
            fontFamily: fonts.semiBold,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  chipCompact: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  label: {
    fontSize: 12,
  },
  labelCompact: {
    fontSize: 11,
  },
});
