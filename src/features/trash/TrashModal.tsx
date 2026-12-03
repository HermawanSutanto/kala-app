import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { RotateCcw, Trash2 } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatIndonesianDate } from '@/utils/date.utils';
import type { PapPhoto } from '@/types/domain.types';

const EMPTY_PHOTOS: PapPhoto[] = [];

function daysRemainingInTrash(deletedAt?: string | null): number {
  if (!deletedAt) return 30;
  const elapsedDays = Math.floor((Date.now() - Date.parse(deletedAt)) / 86_400_000);
  return Math.max(1, 30 - Math.max(0, elapsedDays));
}

export function TrashModal() {
  const visible = useAppStore((s) => s.trashModalOpen);
  const setVisible = useAppStore((s) => s.setTrashModalOpen);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const trashed = useAppStore((s) => s.trashedBySpace[s.activeSpaceId] ?? EMPTY_PHOTOS);
  const restoreTrashedPap = useAppStore((s) => s.restoreTrashedPap);
  const permanentlyDeleteTrashedPap = useAppStore((s) => s.permanentlyDeleteTrashedPap);
  const emptyTrashForActiveSpace = useAppStore((s) => s.emptyTrashForActiveSpace);
  const { colors, spaceTheme, fonts } = useAppTheme();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!activeSpace) return null;

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title="Baru Dihapus"
      subtitle={`${activeSpace.name} · Disimpan 30 hari sebelum hapus permanen`}
    >
      {trashed.length === 0 ? (
        <GlassSurface variant="card" style={styles.emptyCard}>
          <Text style={[styles.emptyTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
            Folder sampah kosong
          </Text>
          <Text style={[styles.emptySub, { color: colors.secondary, fontFamily: fonts.medium }]}>
            PAP yang dihapus akan muncul di sini selama 30 hari sebelum terhapus permanen.
          </Text>
        </GlassSurface>
      ) : (
        <>
          <View style={styles.list}>
            {trashed.map((item) => (
              <GlassSurface key={item.id} variant="card" style={styles.rowCard}>
                <Image
                  source={{ uri: resolvePhotoUri(item.localPath) }}
                  style={styles.thumb}
                  contentFit="cover"
                />
                <View style={styles.rowTexts}>
                  <Text numberOfLines={1} style={[styles.caption, { color: colors.ink, fontFamily: fonts.bold }]}>
                    {item.caption}
                  </Text>
                  <Text numberOfLines={1} style={[styles.meta, { color: colors.secondary, fontFamily: fonts.medium }]}>
                    {formatIndonesianDate(item.dateKey)} · Sisa {daysRemainingInTrash(item.deletedAt)} hari
                  </Text>
                </View>
                <Pressable
                  disabled={busyId !== null}
                  onPress={() => {
                    setBusyId(item.id);
                    void restoreTrashedPap(item.id).finally(() => setBusyId(null));
                  }}
                  accessibilityLabel="Pulihkan foto"
                  style={[styles.iconBtn, { backgroundColor: spaceTheme.tint }]}
                >
                  <RotateCcw size={15} color={spaceTheme.accent} />
                </Pressable>
                <Pressable
                  disabled={busyId !== null}
                  onPress={() => {
                    Alert.alert('Hapus Permanen?', 'File foto akan dihapus permanen dari penyimpanan.', [
                      { text: 'Batal', style: 'cancel' },
                      {
                        text: 'Hapus',
                        style: 'destructive',
                        onPress: () => {
                          setBusyId(item.id);
                          void permanentlyDeleteTrashedPap(item).finally(() => setBusyId(null));
                        },
                      },
                    ]);
                  }}
                  accessibilityLabel="Hapus permanen"
                  style={[styles.iconBtn, { backgroundColor: 'rgba(220,38,38,0.12)' }]}
                >
                  <Trash2 size={15} color="#DC2626" />
                </Pressable>
              </GlassSurface>
            ))}
          </View>

          <Pressable
            onPress={() => {
              Alert.alert(
                'Kosongkan Baru Dihapus?',
                `Semua ${trashed.length} foto di sampah akan dihapus permanen.`,
                [
                  { text: 'Batal', style: 'cancel' },
                  {
                    text: 'Kosongkan',
                    style: 'destructive',
                    onPress: () => {
                      void emptyTrashForActiveSpace();
                    },
                  },
                ]
              );
            }}
            style={[styles.emptyBtn, { borderColor: colors.glassBorder, backgroundColor: colors.glassSurface }]}
          >
            <Text style={[styles.emptyBtnText, { fontFamily: fonts.bold }]}>
              Kosongkan Semua ({trashed.length} foto)
            </Text>
          </Pressable>
        </>
      )}
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    padding: 20,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 14.5,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  list: {
    gap: 8,
    marginBottom: 14,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#1C1C1E',
  },
  rowTexts: {
    flex: 1,
    minWidth: 0,
  },
  caption: {
    fontSize: 13,
  },
  meta: {
    fontSize: 11.5,
    marginTop: 2,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  emptyBtnText: {
    color: '#DC2626',
    fontSize: 13,
  },
});
