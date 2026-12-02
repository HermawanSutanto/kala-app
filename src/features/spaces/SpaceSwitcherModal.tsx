import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppStore } from '@/store/useAppStore';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';

export function SpaceSwitcherModal() {
  const visible = useAppStore((s) => s.spaceSwitcherOpen);
  const setVisible = useAppStore((s) => s.setSpaceSwitcherOpen);
  const setCreateOpen = useAppStore((s) => s.setCreateSpaceOpen);
  const spaces = useAppStore((s) => s.spaces);
  const activeSpaceId = useAppStore((s) => s.activeSpaceId);
  const switchSpace = useAppStore((s) => s.switchSpace);
  const { colors, spaceTheme, fonts } = useAppTheme();

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title="Pilih Space"
    >
      <Text style={[styles.desc, { color: colors.secondary, fontFamily: fonts.medium }]}>
        Kalender, arsip foto, dan tanggal penting tiap Space terpisah sepenuhnya dengan
        warna tema berbeda (Anti Salah Kirim).
      </Text>

      <GlassSurface variant="card" style={styles.listCard}>
        {spaces.map((sp, idx) => {
          const theme = getSpaceThemePreset(sp.themeId);
          const isActive = sp.id === activeSpaceId;
          const subtitle =
            sp.type === 'couple'
              ? `Mode Couple · Maks ${sp.memberCap} anggota`
              : `Mode Circle · ${sp.members.length}/${sp.memberCap} anggota`;

          return (
            <Pressable
              key={sp.id}
              onPress={() => switchSpace(sp.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={[
                styles.row,
                idx < spaces.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.separator,
                },
              ]}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.dot, { backgroundColor: theme.accent }]} />
                <View style={styles.rowTexts}>
                  <Text
                    numberOfLines={1}
                    style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}
                  >
                    {sp.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}
                  >
                    {subtitle}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.statusLabel,
                  {
                    color: isActive ? theme.accent : colors.tertiary,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                {isActive ? 'Aktif' : 'Pilih'}
              </Text>
            </Pressable>
          );
        })}
      </GlassSurface>

      <Pressable
        onPress={() => {
          setVisible(false);
          setCreateOpen(true);
        }}
        accessibilityRole="button"
        style={[styles.createBtn, { backgroundColor: spaceTheme.accent }]}
      >
        <Text style={[styles.createBtnText, { fontFamily: fonts.bold }]}>
          + Buat Space Baru
        </Text>
      </Pressable>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  desc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 12,
  },
  listCard: {
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 999,
  },
  rowTexts: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  statusLabel: {
    fontSize: 12,
  },
  createBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
});
