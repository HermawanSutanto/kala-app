import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BarChart3,
  Bell,
  ChevronRight,
  Cloud,
  Download,
  Lock,
  LogIn,
  LogOut,
  Pencil,
  RefreshCw,
  RotateCcw,
  Share2,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { FilterChip } from '@/components/ui/FilterChip';
import { IosSwitch } from '@/components/ui/IosSwitch';
import { EditTextModal } from '@/features/spaces/EditTextModal';
import { useScrollMinimizeTabBar } from '@/hooks/useScrollMinimizeTabBar';
import { isR2WorkerConfigured } from '@/services/firebase.service';
import {
  checkAndFetchOtaUpdate,
  getOtaStatusInfo,
  reloadForOtaUpdate,
} from '@/services/otaUpdate.service';
import { useAppStore } from '@/store/useAppStore';
import { THEME_PRESETS } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import { MAX_SPACE_NAME_LENGTH } from '@/utils/constants';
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

  const spaces = useAppStore((s) => s.spaces);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const localUserName = useAppStore((s) => s.localUserName);
  const streakReminderEnabled = useAppStore((s) => s.streakReminderEnabled);
  const storageBytes = useAppStore((s) => s.storageBytes);
  const setSpaceSwitcherOpen = useAppStore((s) => s.setSpaceSwitcherOpen);
  const setSpaceTheme = useAppStore((s) => s.setSpaceTheme);
  const setSpaceFrame = useAppStore((s) => s.setSpaceFrame);
  const toggleSpaceHd = useAppStore((s) => s.toggleSpaceHd);
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);
  const hapticsEnabled = useAppStore((s) => s.hapticsEnabled);
  const toggleHapticsEnabled = useAppStore((s) => s.toggleHapticsEnabled);
  const toggleStreakReminder = useAppStore((s) => s.toggleStreakReminder);
  const testPushNotification = useAppStore((s) => s.testPushNotification);
  const exportBackup = useAppStore((s) => s.exportBackup);
  const importBackup = useAppStore((s) => s.importBackup);
  const setWidgetPreviewOpen = useAppStore((s) => s.setWidgetPreviewOpen);
  const setRecapOpen = useAppStore((s) => s.setRecapOpen);
  const setInsightsOpen = useAppStore((s) => s.setInsightsOpen);
  const setMembersModalOpen = useAppStore((s) => s.setMembersModalOpen);
  const setTrashModalOpen = useAppStore((s) => s.setTrashModalOpen);
  const setShareSpaceModalOpen = useAppStore((s) => s.setShareSpaceModalOpen);
  const setJoinSpaceModalOpen = useAppStore((s) => s.setJoinSpaceModalOpen);
  const authUser = useAppStore((s) => s.authUser);
  const authLoading = useAppStore((s) => s.authLoading);
  const syncState = useAppStore((s) => s.syncState);
  const syncMessage = useAppStore((s) => s.syncMessage);
  const pendingSyncCount = useAppStore((s) => s.pendingSyncCount);
  const signInWithGoogle = useAppStore((s) => s.signInWithGoogle);
  const signOutGoogle = useAppStore((s) => s.signOutGoogle);
  const triggerCloudSync = useAppStore((s) => s.triggerCloudSync);
  const trashedCount = useAppStore((s) => (s.trashedBySpace[s.activeSpaceId] ?? []).length);
  const setLocalUserName = useAppStore((s) => s.setLocalUserName);
  const renameActiveSpace = useAppStore((s) => s.renameActiveSpace);
  const deleteSpace = useAppStore((s) => s.deleteSpace);
  const resetDemoDataToFreshSpace = useAppStore((s) => s.resetDemoDataToFreshSpace);
  const showToast = useAppStore((s) => s.showToast);

  const [editMode, setEditMode] = useState<'profile' | 'space' | null>(null);
  const [checkingOta, setCheckingOta] = useState(false);
  const [testingNotif, setTestingNotif] = useState(false);

  if (!activeSpace) return null;

  const capDesc =
    activeSpace.type === 'personal'
      ? 'Album Pribadi · 100% Lokal (tidak di-upload)'
      : activeSpace.type === 'couple'
        ? `Mode Couple terkunci maksimal 2 orang · ${activeSpace.isShared ? 'Cloud' : 'Lokal'}`
        : `Mode Circle maksimal ${activeSpace.memberCap} orang · ${activeSpace.isShared ? 'Cloud' : 'Lokal'}`;

  const r2Configured = isR2WorkerConfigured();
  const otaInfo = getOtaStatusInfo();

  const handleCheckOta = async () => {
    if (checkingOta) return;
    setCheckingOta(true);
    try {
      const result = await checkAndFetchOtaUpdate();
      if (result.status === 'ready_to_reload') {
        Alert.alert('Pembaruan Siap', result.message, [
          { text: 'Nanti', style: 'cancel' },
          {
            text: 'Muat Ulang Sekarang',
            onPress: () => {
              void reloadForOtaUpdate();
            },
          },
        ]);
        return;
      }
      showToast(result.message);
    } finally {
      setCheckingOta(false);
    }
  };

  const handleTestNotifications = async () => {
    if (testingNotif) return;
    setTestingNotif(true);
    try {
      const res = await testPushNotification();
      Alert.alert(res.title, res.message);
    } finally {
      setTestingNotif(false);
    }
  };

  const frames: CalendarFrameStyle[] = ['minimal', 'polaroid', 'film'];

  const handleConfirmDeleteSpace = () => {
    if (spaces.length <= 1) {
      showToast('Minimal harus tersisa 1 Space aktif');
      return;
    }
    Alert.alert(
      `Hapus Space "${activeSpace.name}"?`,
      'Semua foto, komentar, dan tanggal penting di Space ini akan dihapus permanen dari perangkat.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus Space',
          style: 'destructive',
          onPress: () => {
            void deleteSpace(activeSpace.id);
          },
        },
      ]
    );
  };

  const handleConfirmResetData = () => {
    Alert.alert(
      'Mulai Bersih dari Awal?',
      'Semua data demo dan foto lokal akan dihapus, lalu dibuat 1 ruang kosong "Ruang Utamaku".',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Mulai Bersih',
          style: 'destructive',
          onPress: () => {
            void resetDemoDataToFreshSpace();
          },
        },
      ]
    );
  };

  return (
    <>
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

        {/* Akun Google & Cloud Sync (Tahap 2) */}
        <View style={styles.sectionHead}>
          <Text style={[styles.h3, { color: colors.ink, fontFamily: fonts.bold }]}>
            Akun Google & Cloud Sync
          </Text>
          <View style={styles.intimateBadge}>
            <Cloud size={12} color={spaceTheme.accent} />
            <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Firebase + R2
            </Text>
          </View>
        </View>

        <GlassSurface variant="card" style={styles.group}>
          {authUser ? (
            <>
              <View
                style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
              >
                <View style={styles.authUserLeft}>
                  {authUser.photoUrl ? (
                    <Image source={{ uri: authUser.photoUrl }} style={styles.avatarImg} />
                  ) : (
                    <View style={[styles.avatarFallback, { backgroundColor: spaceTheme.tint }]}>
                      <Text style={[styles.avatarInitial, { color: spaceTheme.tintInk, fontFamily: fonts.bold }]}>
                        {authUser.displayName.slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.rowTexts}>
                    <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
                      {authUser.displayName}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}
                    >
                      {authUser.email ?? 'Akun Google terhubung'}
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => {
                    void signOutGoogle();
                  }}
                  disabled={authLoading}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={[styles.miniPillBtn, { backgroundColor: colors.pillMutedBg }]}
                >
                  <LogOut size={13} color={colors.ink} />
                  <Text style={[styles.miniPillText, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                    Keluar
                  </Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => {
                  void triggerCloudSync();
                }}
                style={styles.row}
              >
                <View style={styles.rowTexts}>
                  <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                    {syncState === 'syncing'
                      ? 'Menyinkronkan data...'
                      : pendingSyncCount > 0
                        ? `${pendingSyncCount} item menunggu sinkronisasi`
                        : 'Status Sinkronisasi Ruang Bersama'}
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                    {syncMessage
                      ? syncMessage
                      : !r2Configured
                        ? 'Metadata Firebase siap · Deploy kala-r2-worker untuk sync gambar R2'
                        : 'Hanya Ruang Bersama yang di-sync; Album Pribadi tetap lokal'}
                  </Text>
                </View>
                {syncState === 'syncing' ? (
                  <ActivityIndicator size="small" color={spaceTheme.accent} />
                ) : (
                  <RefreshCw size={15} color={spaceTheme.accent} />
                )}
              </Pressable>
            </>
          ) : (
            <View style={styles.authSignOutBox}>
              <Text style={[styles.authHint, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Login opsional dengan Google untuk berbagi Ruang Couple/Circle lintas perangkat. Album Pribadi tetap 100% lokal dan tidak pernah di-upload.
              </Text>
              <Pressable
                onPress={() => {
                  void signInWithGoogle();
                }}
                disabled={authLoading}
                style={[styles.googleBtn, { backgroundColor: spaceTheme.accent }]}
              >
                {authLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <View style={styles.googleBtnRow}>
                    <LogIn size={15} color="#FFFFFF" />
                    <Text style={[styles.googleBtnText, { fontFamily: fonts.bold }]}>
                      Masuk dengan Google
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
          )}
        </GlassSurface>

        {/* Profil Lokal & Pengelolaan Space */}
        <View style={styles.sectionHead}>
          <Text style={[styles.h3, { color: colors.ink, fontFamily: fonts.bold }]}>
            Profil & Ruang Aktif
          </Text>
          <View style={styles.intimateBadge}>
            <Lock size={12} color={colors.secondary} />
            <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Lokal · Intimate
            </Text>
          </View>
        </View>

        <GlassSurface variant="card" style={styles.group}>
          <Pressable
            onPress={() => setEditMode('profile')}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Nama Profil Lokal
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Tampil sebagai pengirim saat kamu kirim PAP & komentar
              </Text>
            </View>
            <View style={styles.inlineAction}>
              <Text style={[styles.inlineVal, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
                {localUserName}
              </Text>
              <Pencil size={14} color={colors.tertiary} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => setEditMode('space')}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Ubah Nama Space
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                {activeSpace.name}
              </Text>
            </View>
            <Pencil size={15} color={colors.tertiary} />
          </Pressable>

          {activeSpace.members.slice(0, 3).map((m, idx) => {
            const isSelf =
              (authUser && m.id === authUser.uid) || (!activeSpace.isShared && idx === 0);
            return (
              <View
                key={m.id}
                style={[
                  styles.row,
                  idx < Math.min(activeSpace.members.length, 3) - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.separator,
                  },
                ]}
              >
                <View style={styles.rowTexts}>
                  <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                    {m.name}
                    {isSelf ? ' (Kamu)' : ''}
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                    {m.role}
                    {m.birthdayLabel ? ` · Ulang tahun ${m.birthdayLabel}` : ''}
                  </Text>
                </View>
                <Text style={[styles.tagText, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
                  {activeSpace.isShared ? 'Cloud' : 'Lokal'}
                </Text>
              </View>
            );
          })}
          {activeSpace.members.length > 3 ? (
            <View style={[styles.row, { borderTopWidth: 1, borderTopColor: colors.separator }]}>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                + {activeSpace.members.length - 3} anggota lainnya di Space ini ({activeSpace.members.length}/{activeSpace.memberCap})
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => setMembersModalOpen(true)}
            style={[
              styles.row,
              {
                borderTopWidth: 1,
                borderTopColor: colors.separator,
                borderBottomWidth: 1,
                borderBottomColor: colors.separator,
              },
            ]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Kelola Anggota & Ulang Tahun
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Atur daftar anggota & countdown ulang tahun otomatis
              </Text>
            </View>
            <Users size={15} color={spaceTheme.accent} />
          </Pressable>

          {activeSpace.type === 'personal' ? (
            <View style={styles.row}>
              <View style={styles.rowTexts}>
                <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                  Mode Privasi Album Pribadi
                </Text>
                <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                  100% lokal di perangkat (tidak di-upload ke Cloud)
                </Text>
              </View>
              <Lock size={15} color={spaceTheme.accent} />
            </View>
          ) : (
            <Pressable onPress={() => setShareSpaceModalOpen(true)} style={styles.row}>
              <View style={styles.rowTexts}>
                <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                  Undang & Bagikan Ruang (Cloud)
                </Text>
                <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                  {activeSpace.isShared && activeSpace.inviteCode
                    ? `Aktif · Kode ${activeSpace.inviteCode}`
                    : 'Aktifkan sinkronisasi Cloud & buat kode undangan'}
                </Text>
              </View>
              <Share2 size={15} color={spaceTheme.accent} />
            </Pressable>
          )}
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

          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}>
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Getar & Haptic Feedback
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                {hapticsEnabled ? 'Aktif saat mengetuk & mengirim PAP' : 'Nonaktif'}
              </Text>
            </View>
            <IosSwitch
              value={hapticsEnabled}
              onValueChange={toggleHapticsEnabled}
              accessibilityLabel="Aktifkan getar haptic feedback"
            />
          </View>

          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}>
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Pengingat Streak Harian (20:00)
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Notifikasi lokal setiap malam untuk menjaga streak
              </Text>
            </View>
            <IosSwitch
              value={streakReminderEnabled}
              onValueChange={() => {
                void toggleStreakReminder();
              }}
              accessibilityLabel="Aktifkan pengingat streak harian"
            />
          </View>

          <Pressable
            onPress={() => {
              void handleTestNotifications();
            }}
            disabled={testingNotif}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Tes &amp; Diagnostik Notifikasi
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Cek izin OS, token push FCM V1, &amp; kirim notifikasi uji coba
              </Text>
            </View>
            {testingNotif ? (
              <ActivityIndicator size="small" color={spaceTheme.accent} />
            ) : (
              <Bell size={15} color={spaceTheme.accent} />
            )}
          </Pressable>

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

        {/* Local Storage, Export & Data Management */}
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

          <Pressable
            onPress={() => setInsightsOpen(true)}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Statistik & Kilas Balik (Insights)
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Streak terbaik, sorotan wajah, lokasi & mood terbanyak
              </Text>
            </View>
            <BarChart3 size={15} color={spaceTheme.accent} />
          </Pressable>

          <Pressable
            onPress={() => setTrashModalOpen(true)}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Baru Dihapus (Sampah 30 Hari)
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Pulihkan foto terhapus atau bersihkan permanen
              </Text>
            </View>
            <Text style={[styles.storageVal, { color: trashedCount > 0 ? spaceTheme.accent : colors.secondary, fontFamily: fonts.bold }]}>
              {trashedCount} foto
            </Text>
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
            onPress={() => {
              void handleCheckOta();
            }}
            disabled={checkingOta}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Cek Pembaruan Aplikasi (OTA)
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                {`v${otaInfo.runtimeVersion} · channel ${otaInfo.channel}${otaInfo.updateIdShort ? ` · #${otaInfo.updateIdShort}` : ''}`}
              </Text>
            </View>
            {checkingOta ? (
              <ActivityIndicator size="small" color={spaceTheme.accent} />
            ) : (
              <RefreshCw size={15} color={spaceTheme.accent} />
            )}
          </Pressable>

          <Pressable
            onPress={() => {
              void exportBackup();
            }}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Ekspor Cadangan Lokal
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Simpan seluruh Space & foto menjadi file .kala.json
              </Text>
            </View>
            <Download size={15} color={colors.tertiary} />
          </Pressable>

          <Pressable
            onPress={() => {
              Alert.alert(
                'Pulihkan Cadangan Lokal?',
                'Data yang ada di perangkat saat ini akan digantikan oleh isi file cadangan .kala.json.',
                [
                  { text: 'Batal', style: 'cancel' },
                  {
                    text: 'Pilih File',
                    onPress: () => {
                      void importBackup();
                    },
                  },
                ]
              );
            }}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Pulihkan Cadangan Lokal
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Impor ulang seluruh Space & foto dari file .kala.json
              </Text>
            </View>
            <Upload size={15} color={colors.tertiary} />
          </Pressable>

          <Pressable
            onPress={handleConfirmDeleteSpace}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: '#DC2626', fontFamily: fonts.semiBold }]}>
                Hapus Space Ini
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Hapus permanen {activeSpace.name} beserta foto lokalnya
              </Text>
            </View>
            <Trash2 size={15} color="#DC2626" />
          </Pressable>

          <Pressable
            onPress={handleConfirmResetData}
            style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.separator }]}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Mulai Bersih (Hapus Data Demo)
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Kosongkan semua contoh dan mulai dengan 1 ruang kosong
              </Text>
            </View>
            <RotateCcw size={15} color={colors.tertiary} />
          </Pressable>

          <Pressable
            onPress={() => setJoinSpaceModalOpen(true)}
            style={styles.row}
          >
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Gabung Ruang dengan Kode Undangan
              </Text>
              <Text style={[styles.rowSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Masuk ke ruang Couple atau Circle dari pasangan/teman
              </Text>
            </View>
            <UserPlus size={15} color={spaceTheme.accent} />
          </Pressable>
        </GlassSurface>
      </ScrollView>

      <EditTextModal
        visible={editMode === 'profile'}
        onClose={() => setEditMode(null)}
        title="Nama Profil Lokal"
        subtitle="Digunakan pada PAP & catatan baru"
        label="Nama Panggilan"
        placeholder="Contoh: Raka"
        initialValue={localUserName}
        maxLength={24}
        onSubmit={setLocalUserName}
      />

      <EditTextModal
        visible={editMode === 'space'}
        onClose={() => setEditMode(null)}
        title="Ubah Nama Space"
        subtitle="Perbarui nama ruang aktif"
        label="Nama Space"
        placeholder="Contoh: Kita Berdua"
        initialValue={activeSpace.name}
        maxLength={MAX_SPACE_NAME_LENGTH}
        onSubmit={renameActiveSpace}
      />
    </>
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
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlineVal: {
    fontSize: 13,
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
  authUserLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatarImg: {
    width: 38,
    height: 38,
    borderRadius: 999,
  },
  avatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 15,
  },
  miniPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  miniPillText: {
    fontSize: 11.5,
  },
  authSignOutBox: {
    padding: 14,
    gap: 11,
  },
  authHint: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  googleBtn: {
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  googleBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
  },
});
