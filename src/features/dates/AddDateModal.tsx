import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { FilterChip } from '@/components/ui/FilterChip';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { DATE_CATEGORIES, MAX_DATE_TITLE_LENGTH } from '@/utils/constants';
import { addDaysToIso, getTodayDateKey } from '@/utils/date.utils';
import { createDateSchema } from '@/utils/validation.schemas';
import type { DateCategory } from '@/types/domain.types';

export function AddDateModal() {
  const visible = useAppStore((s) => s.addDateOpen);
  const setVisible = useAppStore((s) => s.setAddDateOpen);
  const addImportantDate = useAppStore((s) => s.addImportantDate);
  const showToast = useAppStore((s) => s.showToast);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const { colors, spaceTheme, fonts } = useAppTheme();

  const [title, setTitle] = useState('');
  const [dateIso, setDateIso] = useState(addDaysToIso(getTodayDateKey(), 14));
  const [category, setCategory] = useState<DateCategory>('Trip');

  useEffect(() => {
    if (visible) {
      setTitle('');
      setDateIso(addDaysToIso(getTodayDateKey(), 14));
      setCategory('Trip');
    }
  }, [visible]);

  if (!activeSpace) return null;

  const handleSave = () => {
    const parsed = createDateSchema.safeParse({ title, dateIso, category });
    if (!parsed.success) {
      showToast(parsed.error.issues[0]?.message ?? 'Periksa data tanggal');
      return;
    }
    void addImportantDate(parsed.data);
  };

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title="Tambah Tanggal Penting"
      subtitle={`Pengingat lokal H-1 untuk ${activeSpace.name}`}
    >
      <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
        Judul Momen
      </Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        maxLength={MAX_DATE_TITLE_LENGTH}
        placeholder="Contoh: Liburan ke Jogja"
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
        Tanggal (YYYY-MM-DD)
      </Text>
      <TextInput
        value={dateIso}
        onChangeText={setDateIso}
        placeholder="2026-12-25"
        placeholderTextColor={colors.tertiary}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        style={[
          styles.input,
          styles.monoNum,
          {
            backgroundColor: colors.inputBg,
            borderColor: colors.glassBorder,
            color: colors.ink,
            fontFamily: fonts.medium,
          },
        ]}
      />

      <View style={styles.quickPresets}>
        {[
          { label: '+7 hari', days: 7 },
          { label: '+14 hari', days: 14 },
          { label: '+30 hari', days: 30 },
        ].map((p) => (
          <FilterChip
            key={p.label}
            label={p.label}
            compact
            onPress={() => setDateIso(addDaysToIso(getTodayDateKey(), p.days))}
          />
        ))}
      </View>

      <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
        Kategori
      </Text>
      <View style={styles.catGrid}>
        {DATE_CATEGORIES.map((cat) => (
          <FilterChip
            key={cat}
            label={cat}
            active={category === cat}
            compact
            onPress={() => setCategory(cat)}
          />
        ))}
      </View>

      <Pressable
        onPress={handleSave}
        accessibilityRole="button"
        style={[styles.saveBtn, { backgroundColor: spaceTheme.accent }]}
      >
        <Text style={[styles.saveBtnText, { fontFamily: fonts.bold }]}>
          Simpan ke {activeSpace.name}
        </Text>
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
    marginBottom: 12,
  },
  monoNum: {
    fontVariant: ['tabular-nums'],
  },
  quickPresets: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 18,
  },
  saveBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
});
