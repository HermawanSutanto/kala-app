import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { triggerHaptic } from '@/utils/haptics.utils';
import { computeYearMonthlyCounts } from '@/utils/insights.utils';

const SHORT_MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
] as const;

export function YearHeatmapModal() {
  const visible = useAppStore((s) => s.yearHeatmapOpen);
  const calYear = useAppStore((s) => s.calYear);

  if (!visible) return null;

  return <YearHeatmapContent key={calYear} initialYear={calYear} />;
}

function YearHeatmapContent({ initialYear }: { initialYear: number }) {
  const setVisible = useAppStore((s) => s.setYearHeatmapOpen);
  const setCalendarMonthYear = useAppStore((s) => s.setCalendarMonthYear);
  const calYear = useAppStore((s) => s.calYear);
  const calMonth = useAppStore((s) => s.calMonth);
  const spaces = useAppStore((s) => s.spaces);
  const viewAllSpaces = useAppStore((s) => s.viewAllSpaces);
  const photosBySpace = useAppStore((s) => s.photosBySpace);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const photos = useMemo(
    () =>
      viewAllSpaces
        ? spaces.flatMap((sp) => photosBySpace[sp.id] ?? [])
        : photosBySpace[activeSpace?.id ?? ''] ?? [],
    [viewAllSpaces, spaces, photosBySpace, activeSpace?.id]
  );
  const { colors, spaceTheme, fonts } = useAppTheme();

  const [selectedYear, setSelectedYear] = useState(initialYear);

  const counts = useMemo(
    () => computeYearMonthlyCounts(photos, selectedYear),
    [photos, selectedYear]
  );

  if (!activeSpace) return null;

  const maxCount = Math.max(1, ...counts);
  const yearTotal = counts.reduce((acc, n) => acc + n, 0);

  return (
    <GlassModalSheet
      visible
      onClose={() => setVisible(false)}
      title="Kalender Tahunan"
      subtitle={`${activeSpace.name} · Ketuk bulan untuk langsung melompat`}
    >
      <View style={styles.yearNav}>
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            setSelectedYear((y) => y - 1);
          }}
          style={[styles.yearBtn, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}
        >
          <ChevronLeft size={16} color={colors.ink} />
        </Pressable>

        <View style={styles.yearCenter}>
          <Text style={[styles.yearLabel, { color: colors.ink, fontFamily: fonts.extraBold }]}>
            {selectedYear}
          </Text>
          <Text style={[styles.yearSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
            {yearTotal} PAP sepanjang tahun
          </Text>
        </View>

        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            setSelectedYear((y) => y + 1);
          }}
          style={[styles.yearBtn, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}
        >
          <ChevronRight size={16} color={colors.ink} />
        </Pressable>
      </View>

      <View style={styles.monthGrid}>
        {SHORT_MONTHS_ID.map((label, idx) => {
          const monthNum = idx + 1;
          const count = counts[idx] ?? 0;
          const isCurrentSelection = selectedYear === calYear && monthNum === calMonth;
          const hasPhotos = count > 0;
          const intensity = count / maxCount;

          return (
            <Pressable
              key={label}
              onPress={() => {
                triggerHaptic('selection');
                setCalendarMonthYear(selectedYear, monthNum);
                setVisible(false);
              }}
              style={[
                styles.monthCell,
                {
                  backgroundColor: hasPhotos
                    ? intensity >= 0.65
                      ? spaceTheme.accent
                      : spaceTheme.tint
                    : colors.inputBg,
                  borderColor: isCurrentSelection ? spaceTheme.accent : colors.glassBorder,
                  borderWidth: isCurrentSelection ? 2 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.monthName,
                  {
                    color: hasPhotos && intensity >= 0.65
                      ? '#FFFFFF'
                      : hasPhotos
                        ? spaceTheme.tintInk
                        : colors.ink,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                {label}
              </Text>
              <Text
                style={[
                  styles.monthCount,
                  {
                    color: hasPhotos && intensity >= 0.65
                      ? 'rgba(255,255,255,0.9)'
                      : colors.secondary,
                    fontFamily: fonts.semiBold,
                  },
                ]}
              >
                {count} PAP
              </Text>
            </Pressable>
          );
        })}
      </View>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  yearNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  yearBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearCenter: {
    alignItems: 'center',
  },
  yearLabel: {
    fontSize: 20,
  },
  yearSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  monthCell: {
    width: '31.5%',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    alignItems: 'center',
  },
  monthName: {
    fontSize: 14,
  },
  monthCount: {
    fontSize: 11,
    marginTop: 3,
  },
});
