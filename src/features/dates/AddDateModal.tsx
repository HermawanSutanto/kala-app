import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { FilterChip } from '@/components/ui/FilterChip';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { DATE_CATEGORIES, MAX_DATE_TITLE_LENGTH } from '@/utils/constants';
import {
  WEEKDAYS_ID,
  addDaysToIso,
  buildMonthGrid,
  computeEffectiveDaysLeft,
  formatIndonesianDate,
  formatMonthYearLabel,
  getTodayDateKey,
  isAnnualRecurringCategory,
  parseIsoDate,
  shiftMonth,
} from '@/utils/date.utils';
import { triggerHaptic } from '@/utils/haptics.utils';
import { createDateSchema } from '@/utils/validation.schemas';
import type { DateCategory } from '@/types/domain.types';

export function AddDateModal() {
  const visible = useAppStore((s) => s.addDateOpen);
  const editingDate = useAppStore((s) => s.editingDate);

  if (!visible) return null;

  return <AddDateModalContent key={editingDate?.id ?? 'new'} editingDate={editingDate} />;
}

function AddDateModalContent({
  editingDate,
}: {
  editingDate: ReturnType<typeof useAppStore.getState>['editingDate'];
}) {
  const setVisible = useAppStore((s) => s.setAddDateOpen);
  const addImportantDate = useAppStore((s) => s.addImportantDate);
  const updateImportantDate = useAppStore((s) => s.updateImportantDate);
  const showToast = useAppStore((s) => s.showToast);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const { colors, spaceTheme, fonts } = useAppTheme();

  const initialIso = editingDate ? editingDate.dateIso : addDaysToIso(getTodayDateKey(), 14);
  const initialParsed = parseIsoDate(initialIso) ?? new Date();

  const [title, setTitle] = useState(editingDate ? editingDate.title : '');
  const [dateIso, setDateIso] = useState(initialIso);
  const [pickerYear, setPickerYear] = useState(initialParsed.getFullYear());
  const [pickerMonth, setPickerMonth] = useState(initialParsed.getMonth() + 1);
  const [category, setCategory] = useState<DateCategory>(
    editingDate ? editingDate.category : 'Trip'
  );
  const visible = true;

  const gridSlots = useMemo(
    () => buildMonthGrid(pickerYear, pickerMonth),
    [pickerYear, pickerMonth]
  );

  if (!activeSpace) return null;

  const selectDateIso = (iso: string) => {
    triggerHaptic('selection');
    setDateIso(iso);
    const parsed = parseIsoDate(iso);
    if (parsed) {
      setPickerYear(parsed.getFullYear());
      setPickerMonth(parsed.getMonth() + 1);
    }
  };

  const handleShiftMonth = (delta: number) => {
    triggerHaptic('selection');
    const next = shiftMonth(pickerYear, pickerMonth, delta);
    setPickerYear(next.year);
    setPickerMonth(next.month);
  };

  const handleSave = () => {
    const parsed = createDateSchema.safeParse({ title, dateIso, category });
    if (!parsed.success) {
      showToast(parsed.error.issues[0]?.message ?? 'Periksa data tanggal');
      return;
    }
    triggerHaptic('success');
    if (editingDate) {
      void updateImportantDate({
        dateId: editingDate.id,
        ...parsed.data,
      });
    } else {
      void addImportantDate(parsed.data);
    }
  };

  const isRecurring = isAnnualRecurringCategory(category);
  const daysLeftPreview = computeEffectiveDaysLeft(dateIso, isRecurring);

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title={editingDate ? 'Ubah Tanggal Penting' : 'Tambah Tanggal Penting'}
      subtitle={`Pengingat lokal H-1 untuk ${activeSpace.name}`}
    >
      <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
        Judul Momen
      </Text>
      <KalaTextInput
        previewLabel="Judul Tanggal Penting"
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

      <View style={styles.dateHeaderRow}>
        <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
          Pilih Tanggal
        </Text>
        <Text style={[styles.datePreview, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
          {formatIndonesianDate(dateIso)} ·{' '}
          {daysLeftPreview.isToday
            ? 'Hari ini'
            : daysLeftPreview.isPast
              ? 'Sudah lewat'
              : `H-${daysLeftPreview.daysLeft}`}
          {isRecurring ? ' · Tahunan' : ''}
        </Text>
      </View>

      <View style={styles.quickPresets}>
        {[
          { label: '+7 hari', days: 7 },
          { label: '+14 hari', days: 14 },
          { label: '+30 hari', days: 30 },
          { label: '+90 hari', days: 90 },
        ].map((p) => (
          <FilterChip
            key={p.label}
            label={p.label}
            compact
            onPress={() => selectDateIso(addDaysToIso(getTodayDateKey(), p.days))}
          />
        ))}
      </View>

      {/* Interactive Mini Calendar Picker */}
      <GlassSurface variant="card" style={styles.miniCalCard}>
        <View style={styles.miniCalHeader}>
          <Pressable
            onPress={() => handleShiftMonth(-1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Bulan sebelumnya"
            style={styles.miniNavBtn}
          >
            <ChevronLeft size={16} color={colors.ink} />
          </Pressable>
          <Text style={[styles.miniMonthTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
            {formatMonthYearLabel(pickerYear, pickerMonth)}
          </Text>
          <Pressable
            onPress={() => handleShiftMonth(1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Bulan berikutnya"
            style={styles.miniNavBtn}
          >
            <ChevronRight size={16} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.weekdaysRow}>
          {WEEKDAYS_ID.map((w) => (
            <Text
              key={w}
              style={[styles.weekdayText, { color: colors.tertiary, fontFamily: fonts.semiBold }]}
            >
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.miniGrid}>
          {gridSlots.map((slot) => {
            if (!slot.dayNumber || !slot.dateKey) {
              return <View key={slot.key} style={styles.miniDayEmpty} />;
            }
            const selected = slot.dateKey === dateIso;
            const isToday = slot.dateKey === getTodayDateKey();
            return (
              <Pressable
                key={slot.key}
                onPress={() => selectDateIso(slot.dateKey!)}
                style={[
                  styles.miniDayCell,
                  selected && { backgroundColor: spaceTheme.accent },
                  !selected &&
                    isToday && {
                      borderWidth: 1,
                      borderColor: spaceTheme.accent,
                    },
                ]}
              >
                <Text
                  style={[
                    styles.miniDayText,
                    {
                      color: selected ? '#FFFFFF' : colors.ink,
                      fontFamily: selected ? fonts.bold : fonts.medium,
                    },
                  ]}
                >
                  {slot.dayNumber}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GlassSurface>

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
  dateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  datePreview: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  quickPresets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  miniCalCard: {
    padding: 10,
    marginBottom: 12,
  },
  miniCalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  miniNavBtn: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniMonthTitle: {
    fontSize: 13.5,
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  weekdayText: {
    width: '14.2%',
    textAlign: 'center',
    fontSize: 10.5,
  },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  miniDayEmpty: {
    width: '14.28%',
    height: 32,
  },
  miniDayCell: {
    width: '14.28%',
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniDayText: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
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
