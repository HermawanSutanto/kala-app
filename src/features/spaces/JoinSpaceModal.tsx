import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { LogIn, UserPlus } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { normalizeInviteCode } from '@/utils/sync.utils';

export function JoinSpaceModal() {
  const visible = useAppStore((s) => s.joinSpaceModalOpen);
  const pendingInviteCode = useAppStore((s) => s.pendingInviteCode);

  if (!visible) return null;

  return <JoinSpaceContent key={pendingInviteCode || 'empty'} initialCode={pendingInviteCode} />;
}

function JoinSpaceContent({ initialCode }: { initialCode: string }) {
  const setVisible = useAppStore((s) => s.setJoinSpaceModalOpen);
  const authUser = useAppStore((s) => s.authUser);
  const authLoading = useAppStore((s) => s.authLoading);
  const signInWithGoogle = useAppStore((s) => s.signInWithGoogle);
  const joinSpaceByCode = useAppStore((s) => s.joinSpaceByCode);
  const showToast = useAppStore((s) => s.showToast);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const [code, setCode] = useState(() => normalizeInviteCode(initialCode));
  const [busy, setBusy] = useState(false);

  const handleJoin = async () => {
    const clean = normalizeInviteCode(code);
    if (clean.length < 4) {
      showToast('Masukkan kode undangan yang valid (contoh: KALA-XXXXXX)');
      return;
    }
    setBusy(true);
    try {
      await joinSpaceByCode(clean);
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassModalSheet
      visible
      onClose={() => setVisible(false)}
      title="Gabung Ruang Bersama"
      subtitle="Masukkan kode undangan dari pasangan atau anggota circle"
    >
      {!authUser ? (
        <GlassSurface variant="card" style={styles.authCard}>
          <Text style={[styles.authDesc, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Untuk bergabung ke Ruang Bersama lintas perangkat, masuk terlebih dahulu dengan akun Google kamu.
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
      ) : (
        <>
          <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Kode Undangan / Link Kala
          </Text>
          <KalaTextInput
            previewLabel="Kode Undangan"
            value={code}
            onChangeText={(txt) => setCode(txt.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="Contoh: KALA-8F2K9P"
            placeholderTextColor={colors.tertiary}
            style={[
              styles.input,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.glassBorder,
                color: colors.ink,
                fontFamily: fonts.bold,
              },
            ]}
          />

          <Text style={[styles.helper, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Batas anggota otomatis ditegakkan server: Couple maksimal 2 orang dan Circle maksimal 10 orang.
          </Text>

          <Pressable
            onPress={() => {
              void handleJoin();
            }}
            disabled={busy}
            style={[styles.primaryBtn, { backgroundColor: spaceTheme.accent }]}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <View style={styles.btnRow}>
                <UserPlus size={15} color="#FFFFFF" />
                <Text style={[styles.primaryBtnText, { fontFamily: fonts.bold }]}>
                  Gabung Sekarang
                </Text>
              </View>
            )}
          </Pressable>
        </>
      )}
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  authCard: {
    padding: 14,
    gap: 12,
  },
  authDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  label: {
    fontSize: 12,
    marginBottom: 6,
  },
  input: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 15,
    letterSpacing: 1,
    marginBottom: 10,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 16,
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
});
