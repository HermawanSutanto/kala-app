import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Lock } from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { FilterChip } from '@/components/ui/FilterChip';
import { IosSwitch } from '@/components/ui/IosSwitch';
import { useScrollMinimizeTabBar } from '@/hooks/useScrollMinimizeTabBar';
import { useAppStore } from '@/store/useAppStore';
import { THEME_PRESETS } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import type { CalendarFrameStyle } from '@/types/domain.types';

function formatBytesReadable(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`;
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

export default function SpaceScreen() {
  const insets = useSafeAreaInsets();
  const { handleScroll } = useScrollMinimizeTabBar();
  const { colors, spaceTheme, darkMode, fonts } = useAppTheme();

  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const storageBytes = useAppStore((s) => s.storageBytes);
  const setSpaceSwitcherOpen = useAppStore((s) => s.setSpaceSwitcherOpen);
  const setSpaceTheme = useAppStore((s) => s.setSpaceTheme);
  const setSpaceFrame = useAppStore((s) => s.setSpaceFrame);
  const toggleSpaceHd = useAppStore((s) => s.toggleSpaceHd);
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);
  const setWidgetPreviewOpen = useAppStore((s) => s.setWidgetPreviewOpen);
  const setRecapOpen = useAppStore((s) => s.setRecapOpen);
  const showToast = useAppStore((s) => s.showToast);

  if (!activeSpace) return null;

  const capDesc =
    activeSpace.type === 'couple'
      ? 'Mode Couple terkunci maksimal 2 orang'
      : `Mode Circle dibatasi maksimal ${activeSpace.memberCap} orang`;

  const frames: CalendarFrameStyle[] = ['minimal', 'polaroid', 'film'];

  return (
    <ScrollView
      onScroll={handleScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 8, paddingBottom: 112 + insets.bottom },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerBlock}>
          <Text style={[styles.h2, { color: colors.ink, fontFamily: fonts.bold }]}>
            Ruang
          </Text>
          <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
            {activeSpace.name} · {capDesc}
          </Text>
        </View>
        <Pressable onPress={() => setSpaceSwitcherOpen(true)}>
          <GlassSurface variant="pill" style={styles.switchPill}>
            <Text style={[styles.switchPillText, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
              Ganti
            </Text>
          </GlassSurface>
        </Pressable>
      </View>

      {/* Members */}
      <View style={styles.sectionHead}>
        <Text style={[styles.h3, { color: colors.ink, fontFamily: fonts.bold }]}>
          Anggota Space ({activeSpace.members.length}/{activeSpace.memberCap})
        </Text>
        <View style={styles.intimateBadge}>
          <Lock size={12} color={colors.secondary} />
          <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Lokal · Intimate
          </Text>
        </View>
      </View>

      <GlassSurface variant="card" style={styles.group}>
        {activeSpace.members.slice(0, 4).map((m, idx) => (
          <View
            key={m.id}
            style={[
              styles.row,
              idx < Math.min(activeSpace.members.length, 4) - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: colors.separator,
              },
            ]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                {m.name}
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                {m.role}
                {m.birthdayLabel ? ` · Ulang tahun ${m.birthdayLabel}` : ''}
              </Text>
            </View>
            <Text style={[styles.tagText, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
              Lokal
            </Text>
          </View>
        ))}
        {activeSpace.members.length > 4 ? (
          <View style={[styles.row, { borderTopWidth: 1, borderTopColor: colors.separator }]}>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              + {activeSpace.members.length - 4} anggota lainnya di Space ini
            </Text>
          </View>
        ) : null}
      </GlassSurface>

      {/* Customization & Quality */}
      <View style={styles.sectionHead}>
        <Text style={[styles.h3, { color: colors.ink, fontFamily: fonts.bold }]}>
          Kustomisasi & Kualitas
        </Text>
      </View>

      <GlassSurface variant="card" style={styles.group}>
        <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}>
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Warna Tema Space
            </Text>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Pembeda visual Anti Salah Kirim
            </Text>
          </View>
          <View style={styles.swatchRow}>
            {THEME_PRESETS.map((t) => {
              const active = activeSpace.themeId === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setSpaceTheme(t.id)}
                  accessibilityLabel={`Tema ${t.name}`}
                  style={[
                    styles.swatch,
                    { backgroundColor: t.accent },
                    active && {
                      borderWidth: 2.5,
                      borderColor: colors.ink,
                    },
                  ]}
                />
              );
            })}
          </View>
        </View>

        <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}>
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Frame Kalender
            </Text>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Gaya bingkai kotak tanggal
            </Text>
          </View>
          <View style={styles.frameRow}>
            {frames.map((f) => (
              <FilterChip
                key={f}
                label={f.charAt(0).toUpperCase() + f.slice(1)}
                active={activeSpace.frameStyle === f}
                compact
                onPress={() => setSpaceFrame(f)}
              />
            ))}
          </View>
        </View>

        <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}>
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Kualitas Foto HD Original
            </Text>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              {activeSpace.hdQuality
                ? 'Resolusi tinggi aktif (~1.4 MB)'
                : 'Standar WebP hemat (~150 KB)'}
            </Text>
          </View>
          <IosSwitch
            value={activeSpace.hdQuality}
            onValueChange={toggleSpaceHd}
            accessibilityLabel="Toggle kualitas HD"
          />
        </View>

        <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}>
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Mode Gelap (Dark Mode)
            </Text>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Sesuaikan kontras kaca untuk malam hari
            </Text>
          </View>
          <IosSwitch
            value={darkMode}
            onValueChange={toggleDarkMode}
            accessibilityLabel="Aktifkan mode gelap"
          />
        </View>

        <Pressable onPress={() => setWidgetPreviewOpen(true)} style={styles.row}>
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Pratinjau Home Screen Widget
            </Text>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Lihat tampilan widget 2×2 & 4×2
            </Text>
          </View>
          <ChevronRight size={16} color={colors.tertiary} />
        </Pressable>
      </GlassSurface>

      {/* Local Storage, Export & Stage 2 Cloud */}
      <View style={styles.sectionHead}>
        <Text style={[styles.h3, { color: colors.ink, fontFamily: fonts.bold }]}>
          Ekspor & Penyimpanan
        </Text>
      </View>

      <GlassSurface variant="card" style={styles.group}>
        <Pressable
          onPress={() => setRecapOpen(true)}
          style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
        >
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Ekspor Poster Kolase & PDF
            </Text>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Kalender bulanan siap cetak atau dibagikan
            </Text>
          </View>
          <ChevronRight size={16} color={colors.tertiary} />
        </Pressable>

        <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}>
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Penyimpanan Foto Lokal
            </Text>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Total ukuran foto tersimpan di perangkat
            </Text>
          </View>
          <Text style={[styles.storageVal, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
            {formatBytesReadable(storageBytes)}
          </Text>
        </View>

        <Pressable
          onPress={() =>
            showToast('Login, Sharing Space & Cloud Backup hadir di pengembangan Tahap 2')
          }
          style={styles.row}
        >
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Login, Sharing & Cloud Backup
            </Text>
            <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Direncanakan untuk Tahap 2 (saat ini mode lokal aktif)
            </Text>
          </View>
          <Text style={[styles.stageBadge, { color: colors.tertiary, fontFamily: fonts.bold }]}>
            Tahap 2
          </Text>
        </Pressable>
      </GlassSurface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 15,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingTop: 4,
    gap: 10,
  },
  headerBlock: {
    flex: 1,
  },
  h2: {
    fontSize: 21,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 14,
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  switchPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  switchPillText: {
    fontSize: 12.5,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  intimateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  group: {
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  rowTexts: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 13.5,
  },
  rowSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  tagText: {
    fontSize: 11.5,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  swatch: {
    width: 24,
    height: 24,
    borderRadius: 999,
  },
  frameRow: {
    flexDirection: 'row',
    gap: 4,
  },
  storageVal: {
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  stageBadge: {
    fontSize: 11.5,
  },
});
