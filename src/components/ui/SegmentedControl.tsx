import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppTheme } from '@/theme/useAppTheme';

export interface SegmentOption<T extends string> {
  key: T;
  label: string;
  icon: (color: string) => React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
  options: [SegmentOption<T>, SegmentOption<T>];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { colors, spaceTheme, fonts } = useAppTheme();

  return (
    <GlassSurface variant="pill" style={styles.container}>
      <View style={styles.row}>
        {options.map((opt) => {
          const active = opt.key === value;
          const color = active ? spaceTheme.accent : colors.secondary;
          return (
            <Pressable
              key={opt.key}
              onPress={() => onChange(opt.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.button,
                active && {
                  backgroundColor: colors.glassPillActive,
                },
              ]}
            >
              {opt.icon(color)}
              <Text style={[styles.label, { color, fontFamily: fonts.bold }]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 4,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  button: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: {
    fontSize: 12.5,
  },
});
