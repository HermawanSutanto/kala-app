import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, CloudUpload, Lock } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppStore } from '@/store/useAppStore';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';

export function CloudMigrationModal() {
  const visible = useAppStore((s) => s.cloudMigrationModalOpen);

  if (!visible) return null;

  return <CloudMigrationContent />;
}

function CloudMigrationContent() {
  const setVisible = useAppStore((s) => s.setCloudMigrationModalOpen);
  const spaces = useAppStore((s) => s.spaces);
  const photosBySpace = useAppStore((s) => s.photosBySpace);
  const migrateLocalSpacesToCloud = useAppStore((s) => s.migrateLocalSpacesToCloud);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const eligibleSpaces = spaces.filter((s) => s.type !== 'personal' && !s.isShared);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    eligibleSpaces.map((s) => s.id)
  );
  const [busy, setBusy] = useState(false);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleMigrate = async () => {
    setBusy(true);
    try {
      await migrateLocalSpacesToCloud(selectedIds);
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassModalSheet
      visible
      onClose={() => setVisible(false)}
      title="Sinkronkan Ruang Lama ke Cloud?"
      subtitle="Pilih Ruang Couple/Circle yang ingin dibagikan antar perangkat"
    >
      <Text style={[styles.desc, { color: colors.secondary, fontFamily: fonts.medium }]}>
        Ruang yang dipilih akan dihubungkan ke Firebase & Cloudflare R2 memakai ID unik tanpa duplikasi.
      </Text>

      <GlassSurface variant="card" style={styles.listCard}>
        {eligibleSpaces.map((sp, idx) => {
          const active = selectedIds.includes(sp.id);
          const theme = getSpaceThemePreset(sp.themeId);
          const count = (photosBySpace[sp.id] ?? []).length;
          return (
            <Pressable
              key={sp.id}
              onPress={() => toggleId(sp.id)}
              style={[
                styles.row,
                idx < eligibleSpaces.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.separator,
                },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: theme.accent }]} />
              <View style={styles.texts}>
                <Text style={[styles.name, { color: colors.ink, fontFamily: fonts.bold }]}>
                  {sp.name}
                </Text>
                <Text style={[styles.meta, { color: colors.secondary, fontFamily: fonts.medium }]}>
                  {sp.type === 'couple' ? 'Couple' : 'Circle'} · {count} foto
                </Text>
              </View>
              <View
                style={[
                  styles.checkBox,
                  {
                    backgroundColor: active ? theme.accent : colors.glassSurface,
                    borderColor: active ? theme.accent : colors.glassBorder,
                  },
                ]}
              >
                {active ? <Check size={13} color="#FFFFFF" strokeWidth={2.5} /> : null}
              </View>
            </Pressable>
          );
        })}
      </GlassSurface>

      <View style={styles.privacyNote}>
        <Lock size={13} color={colors.secondary} />
        <Text style={[styles.noteText, { color: colors.secondary, fontFamily: fonts.medium }]}>
          Album Pribadi tidak ikut di-upload dan tetap 100% tersimpan lokal.
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => setVisible(false)}
          disabled={busy}
          style={[
            styles.laterBtn,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
        >
          <Text style={[styles.laterText, { color: colors.ink, fontFamily: fonts.semiBold }]}>
            Nanti Saja
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void handleMigrate();
          }}
          disabled={busy || selectedIds.length === 0}
          style={[
            styles.syncBtn,
            {
              backgroundColor: spaceTheme.accent,
              opacity: selectedIds.length === 0 ? 0.5 : 1,
            },
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <View style={styles.btnRow}>
              <CloudUpload size={15} color="#FFFFFF" />
              <Text style={[styles.syncText, { fontFamily: fonts.bold }]}>
                Sinkronkan ({selectedIds.length})
              </Text>
            </View>
          )}
        </Pressable>
      </View>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  desc: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  listCard: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  texts: {
    flex: 1,
  },
  name: {
    fontSize: 14,
  },
  meta: {
    fontSize: 12,
    marginTop: 1,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  noteText: {
    fontSize: 12,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  laterBtn: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  laterText: {
    fontSize: 13.5,
  },
  syncBtn: {
    flex: 1.4,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  syncText: {
    color: '#FFFFFF',
    fontSize: 13.5,
  },
});
