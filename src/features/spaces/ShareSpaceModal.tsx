import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Cloud, CloudOff, LogIn, Share2, Users } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { isR2WorkerConfigured } from '@/services/firebase.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';

export function ShareSpaceModal() {
  const visible = useAppStore((s) => s.shareSpaceModalOpen);
  const activeSpaceId = useAppStore((s) => s.activeSpaceId);

  if (!visible) return null;

  return <ShareSpaceContent key={activeSpaceId} />;
}

function ShareSpaceContent() {
  const setVisible = useAppStore((s) => s.setShareSpaceModalOpen);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const authUser = useAppStore((s) => s.authUser);
  const authLoading = useAppStore((s) => s.authLoading);
  const signInWithGoogle = useAppStore((s) => s.signInWithGoogle);
  const enableCloudSyncForSpace = useAppStore((s) => s.enableCloudSyncForSpace);
  const leaveSharedSpace = useAppStore((s) => s.leaveSharedSpace);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const [busy, setBusy] = useState(false);

  if (!activeSpace) return null;

  const isPersonal = activeSpace.type === 'personal';
  const r2Ready = isR2WorkerConfigured();

  const handleEnableOrGenerate = async () => {
    setBusy(true);
    try {
      await enableCloudSyncForSpace(activeSpace.id);
    } finally {
      setBusy(false);
    }
  };

  const handleShareCode = async () => {
    const code = activeSpace.inviteCode;
    if (!code) return;
    await Share.share({
      message: `Yuk gabung ke ruang "${activeSpace.name}" di Kala!\nKode undangan: ${code}\nBuka link: kala://invite/${code}`,
    });
  };

  const handleConfirmLeave = () => {
    Alert.alert(
      `Keluar dari "${activeSpace.name}"?`,
      'Salinan lokal ruang ini juga akan dihapus dari perangkatmu.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar Ruang',
          style: 'destructive',
          onPress: () => {
            void leaveSharedSpace(activeSpace.id);
          },
        },
      ]
    );
  };

  return (
    <GlassModalSheet
      visible
      onClose={() => setVisible(false)}
      title="Bagikan & Cloud Sync"
      subtitle={`${activeSpace.name} · ${activeSpace.members.length}/${activeSpace.memberCap} anggota`}
    >
      {isPersonal ? (
        <GlassSurface variant="card" style={styles.card}>
          <View style={styles.rowIcon}>
            <CloudOff size={18} color={spaceTheme.accent} />
            <Text style={[styles.cardTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
              Album Pribadi (100% Lokal)
            </Text>
          </View>
          <Text style={[styles.desc, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Ruang bertipe Pribadi tidak pernah di-upload ke Firebase maupun Cloudflare R2 agar koleksi personalmu tetap sepenuhnya berada di perangkat.
          </Text>
        </GlassSurface>
      ) : !authUser ? (
        <GlassSurface variant="card" style={styles.card}>
          <Text style={[styles.desc, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Masuk dengan Google untuk mengaktifkan sinkronisasi Firebase + Cloudflare R2 dan mengundang pasangan/circle.
          </Text>
          <Pressable
            onPress={() => {
              void signInWithGoogle();
            }}
            disabled={authLoading}
            style={[styles.primaryBtn, { backgroundColor: spaceTheme.accent }]}
          >
            {authLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <View style={styles.btnRow}>
                <LogIn size={15} color="#FFFFFF" />
                <Text style={[styles.primaryBtnText, { fontFamily: fonts.bold }]}>
                  Masuk dengan Google
                </Text>
              </View>
            )}
          </Pressable>
        </GlassSurface>
      ) : !activeSpace.isShared || !activeSpace.inviteCode ? (
        <GlassSurface variant="card" style={styles.card}>
          <View style={styles.rowIcon}>
            <Cloud size={18} color={spaceTheme.accent} />
            <Text style={[styles.cardTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
              Hubungkan Ruang ke Cloud
            </Text>
          </View>
          <Text style={[styles.desc, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Seluruh foto, caption, reaksi, komentar, dan tanggal penting di ruang ini akan disinkronkan dengan anggota yang kamu undang. Foto tetap disimpan lokal dan diunduh seperlunya saja.
          </Text>
          <Pressable
            onPress={() => {
              void handleEnableOrGenerate();
            }}
            disabled={busy}
            style={[styles.primaryBtn, { backgroundColor: spaceTheme.accent }]}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={[styles.primaryBtnText, { fontFamily: fonts.bold }]}>
                Aktifkan Cloud & Buat Kode Undangan
              </Text>
            )}
          </Pressable>
        </GlassSurface>
      ) : (
        <View style={styles.stack}>
          <GlassSurface variant="card" style={styles.codeCard} tintColor={spaceTheme.tint}>
            <Text style={[styles.codeKicker, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
              KODE UNDANGAN RUANG
            </Text>
            <Text style={[styles.codeValue, { color: spaceTheme.tintInk, fontFamily: fonts.extraBold }]}>
              {activeSpace.inviteCode}
            </Text>
            <View style={styles.capPill}>
              <Users size={12} color={spaceTheme.tintInk} />
              <Text style={[styles.capText, { color: spaceTheme.tintInk, fontFamily: fonts.semiBold }]}>
                {activeSpace.members.length}/{activeSpace.memberCap} anggota terhubung
              </Text>
            </View>
          </GlassSurface>

          {!r2Ready ? (
            <GlassSurface variant="card" style={styles.warnCard}>
              <Text style={[styles.warnText, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Catatan: EXPO_PUBLIC_R2_WORKER_URL belum diisi di .env. Teks & metadata sudah sinkron lewat Firebase Firestore, sementara upload foto membutuhkan deploy kala-r2-worker.
              </Text>
            </GlassSurface>
          ) : null}

          <Pressable
            onPress={() => {
              void handleShareCode();
            }}
            style={[styles.primaryBtn, { backgroundColor: spaceTheme.accent }]}
          >
            <View style={styles.btnRow}>
              <Share2 size={15} color="#FFFFFF" />
              <Text style={[styles.primaryBtnText, { fontFamily: fonts.bold }]}>
                Bagikan Kode & Link Undangan
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={handleConfirmLeave}
            style={[
              styles.secondaryBtn,
              { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
            ]}
          >
            <Text style={[styles.leaveText, { fontFamily: fonts.bold }]}>
              Keluar dari Ruang Bersama
            </Text>
          </Pressable>
        </View>
      )}
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
  },
  card: {
    padding: 14,
    gap: 10,
  },
  rowIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
  },
  codeCard: {
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  codeKicker: {
    fontSize: 11,
    letterSpacing: 0.8,
  },
  codeValue: {
    fontSize: 26,
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  capPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  capText: {
    fontSize: 12,
  },
  warnCard: {
    padding: 12,
  },
  warnText: {
    fontSize: 12,
    lineHeight: 17,
  },
  primaryBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  secondaryBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  leaveText: {
    color: '#DC2626',
    fontSize: 13,
  },
});
