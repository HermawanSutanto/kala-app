import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { FilterChip } from '@/components/ui/FilterChip';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import { useAppStore } from '@/store/useAppStore';
import { THEME_PRESETS, getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import { MAX_SPACE_NAME_LENGTH } from '@/utils/constants';
import { createSpaceSchema } from '@/utils/validation.schemas';
import type { SpaceMode, ThemePresetId } from '@/types/domain.types';

export function CreateSpaceModal() {
  const visible = useAppStore((s) => s.createSpaceOpen);
  const setVisible = useAppStore((s) => s.setCreateSpaceOpen);
  const createSpace = useAppStore((s) => s.createSpace);
  const showToast = useAppStore((s) => s.showToast);
  const { colors, fonts } = useAppTheme();

  const [name, setName] = useState('');
  const [type, setType] = useState<SpaceMode>('circle');
  const [themeId, setThemeId] = useState<ThemePresetId>('terracotta');

  const selectedTheme = getSpaceThemePreset(themeId);

  const handleSubmit = () => {
    const parsed = createSpaceSchema.safeParse({ name, type, themeId });
    if (!parsed.success) {
      showToast(parsed.error.issues[0]?.message ?? 'Periksa nama Space');
      return;
    }
    createSpace(parsed.data);
    setName('');
    setType('circle');
    setThemeId('terracotta');
  };

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title="Buat Space Baru"
      subtitle={
        type === 'personal'
          ? 'Album Pribadi 100% lokal (tidak pernah di-upload ke Cloud)'
          : 'Tersimpan lokal & dapat dibagikan lewat Cloud'
      }
    >
      <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
        Nama Space
      </Text>
      <KalaTextInput
        previewLabel="Nama Space"
        value={name}
        onChangeText={setName}
        maxLength={MAX_SPACE_NAME_LENGTH}
        placeholder="Contoh: Sahabat SMA atau Kita Berdua"
        placeholderTextColor={colors.tertiary}
        style={[
          styles.input,
          {
            backgroundColor: colors.inputBg,
            borderColor: colors.glassBorder,
            color: colors.ink,
            fontFamily: fonts.medium,
          },
        ]}
      />

      <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
        Mode Ruang
      </Text>
      <View style={styles.chipRow}>
        <FilterChip
          label="Pribadi (Lokal)"
          active={type === 'personal'}
          onPress={() => setType('personal')}
        />
        <FilterChip
          label="Couple (maks 2)"
          active={type === 'couple'}
          onPress={() => setType('couple')}
        />
        <FilterChip
          label="Circle (maks 10)"
          active={type === 'circle'}
          onPress={() => setType('circle')}
        />
      </View>

      <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
        Warna Tema (Anti Salah Kirim)
      </Text>
      <View style={styles.swatchList}>
        {THEME_PRESETS.map((preset) => {
          const active = preset.id === themeId;
          return (
            <Pressable
              key={preset.id}
              onPress={() => setThemeId(preset.id)}
              accessibilityRole="button"
              accessibilityLabel={`Tema ${preset.name}`}
              accessibilityState={{ selected: active }}
              style={[
                styles.swatchItem,
                {
                  borderColor: active ? colors.ink : colors.glassBorder,
                  backgroundColor: active ? preset.tint : colors.glassSurface,
                },
              ]}
            >
              <View style={[styles.swatchDot, { backgroundColor: preset.accent }]} />
              <Text
                style={[
                  styles.swatchName,
                  {
                    color: active ? preset.tintInk : colors.ink,
                    fontFamily: fonts.semiBold,
                  },
                ]}
              >
                {preset.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={handleSubmit}
        accessibilityRole="button"
        style={[styles.submitBtn, { backgroundColor: selectedTheme.accent }]}
      >
        <Text style={[styles.submitText, { fontFamily: fonts.bold }]}>Buat Space</Text>
      </Pressable>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    marginBottom: 6,
  },
  input: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13.5,
    marginBottom: 14,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  swatchList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  swatchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  swatchDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  swatchName: {
    fontSize: 12,
  },
  submitBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
});
