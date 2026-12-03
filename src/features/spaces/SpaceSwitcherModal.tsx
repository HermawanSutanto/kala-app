import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { THEME_PRESETS, getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';

export function SpaceSwitcherModal() {
  const visible = useAppStore((s) => s.spaceSwitcherOpen);
  const setVisible = useAppStore((s) => s.setSpaceSwitcherOpen);
  const setCreateOpen = useAppStore((s) => s.setCreateSpaceOpen);
  const setJoinSpaceModalOpen = useAppStore((s) => s.setJoinSpaceModalOpen);
  const spaces = useAppStore((s) => s.spaces);
  const activeSpaceId = useAppStore((s) => s.activeSpaceId);
  const viewAllSpaces = useAppStore((s) => s.viewAllSpaces);
  const switchSpace = useAppStore((s) => s.switchSpace);
  const setViewAllSpaces = useAppStore((s) => s.setViewAllSpaces);
  const { colors, spaceTheme, fonts } = useAppTheme();

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title="Pilih Space"
    >
      <Text style={[styles.desc, { color: colors.secondary, fontFamily: fonts.medium }]}>
        Pilih 1 ruang fokus atau buka Semua Ruang untuk melihat seluruh kenangan dengan border warna masing-masing.
      </Text>

      <GlassSurface variant="card" style={styles.listCard}>
        {spaces.length > 1 ? (
          <Pressable
            onPress={() => setViewAllSpaces(true)}
            accessibilityRole="button"
            accessibilityState={{ selected: viewAllSpaces }}
            style={[
              styles.row,
              {
                borderBottomWidth: 1,
                borderBottomColor: colors.separator,
              },
            ]}
          >
            <View style={styles.rowLeft}>
              <View style={styles.multiDots}>
                {THEME_PRESETS.slice(0, 3).map((t) => (
                  <View
                    key={t.id}
                    style={[styles.miniDot, { backgroundColor: t.accent }]}
                  />
                ))}
              </View>
              <View style={styles.rowTexts}>
                <Text
                  numberOfLines={1}
                  style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bold }]}
                >
                  Semua Ruang
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}
                >
                  Gabungkan {spaces.length} ruang · dibedakan warna border foto
                </Text>
              </View>
            </View>
            <Text
              style={[
                styles.statusLabel,
                {
                  color: viewAllSpaces ? spaceTheme.accent : colors.tertiary,
                  fontFamily: fonts.bold,
                },
              ]}
            >
              {viewAllSpaces ? 'Aktif' : 'Pilih'}
            </Text>
          </Pressable>
        ) : null}

        {spaces.map((sp, idx) => {
          const theme = getSpaceThemePreset(sp.themeId);
          const isActive = !viewAllSpaces && sp.id === activeSpaceId;
          const subtitle =
            sp.type === 'personal'
              ? 'Album Pribadi · 100% Lokal (tidak di-upload)'
              : sp.type === 'couple'
                ? `Couple · ${sp.members.length}/${sp.memberCap} · ${sp.isShared ? 'Cloud' : 'Lokal'}`
                : `Circle · ${sp.members.length}/${sp.memberCap} · ${sp.isShared ? 'Cloud' : 'Lokal'}`;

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

      <View style={styles.actionsCol}>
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

        <Pressable
          onPress={() => {
            setVisible(false);
            setJoinSpaceModalOpen(true);
          }}
          accessibilityRole="button"
          style={[
            styles.joinBtn,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
        >
          <Text style={[styles.joinBtnText, { color: colors.ink, fontFamily: fonts.bold }]}>
            Gabung Ruang dengan Kode Undangan
          </Text>
        </Pressable>
      </View>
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
  multiDots: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 22,
  },
  miniDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
    marginRight: -3,
    borderWidth: 1,
    borderColor: '#FFFFFF',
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
  actionsCol: {
    gap: 8,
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
  joinBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  joinBtnText: {
    fontSize: 13.5,
  },
});
