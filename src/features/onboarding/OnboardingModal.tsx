import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  CalendarHeart,
  Heart,
  Lock,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import { useAppStore } from '@/store/useAppStore';
import { THEME_PRESETS, getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import { MAX_SPACE_NAME_LENGTH } from '@/utils/constants';
import { triggerHaptic } from '@/utils/haptics.utils';
import type { SpaceMode, ThemePresetId } from '@/types/domain.types';

export function WelcomeOnboardingScreen() {
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [step, setStep] = useState<'welcome' | 'setup'>('welcome');
  const [userName, setUserName] = useState('');
  const [spaceName, setSpaceName] = useState('Kita Berdua');
  const [spaceType, setSpaceType] = useState<SpaceMode>('couple');
  const [themeId, setThemeId] = useState<ThemePresetId>('terracotta');
  const [busyMode, setBusyMode] = useState<'sample' | 'empty' | null>(null);

  const { colors, fonts } = useAppTheme(themeId);
  const selectedPreset = getSpaceThemePreset(themeId);

  const handleSelectMode = (nextMode: SpaceMode) => {
    triggerHaptic('selection');
    setSpaceType(nextMode);
    if (
      spaceName === 'Kita Berdua' ||
      spaceName === 'Circle Kami' ||
      spaceName === 'Album Pribadiku'
    ) {
      setSpaceName(
        nextMode === 'personal'
          ? 'Album Pribadiku'
          : nextMode === 'couple'
            ? 'Kita Berdua'
            : 'Circle Kami'
      );
    }
  };

  const handleStart = async (mode: 'sample' | 'empty') => {
    if (busyMode) return;
    triggerHaptic('success');
    setBusyMode(mode);
    try {
      await completeOnboarding({
        userName,
        spaceName,
        spaceType,
        themeId,
        mode,
      });
    } finally {
      setBusyMode(null);
    }
  };

  if (step === 'welcome') {
    return (
      <SafeAreaView style={styles.root}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.welcomeScroll}
        >
          <View style={styles.heroCenter}>
            <View style={[styles.appIconFrame, { borderColor: selectedPreset.ring }]}>
              <Image
                source={require('../../../assets/icon.png')}
                style={styles.heroIcon}
                contentFit="cover"
              />
            </View>
            <View style={[styles.badgePill, { backgroundColor: selectedPreset.tint }]}>
              <Sparkles size={13} color={selectedPreset.accent} />
              <Text
                style={[styles.badgeText, { color: selectedPreset.tintInk, fontFamily: fonts.bold }]}
              >
                Kala · Daily PAP Calendar
              </Text>
            </View>
            <Text style={[styles.heroTitle, { color: colors.ink, fontFamily: fonts.extraBold }]}>
              Selamat datang di Kala
            </Text>
            <Text style={[styles.heroSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Simpan momen harianmu dalam kalender visual yang hangat, rapi, dan 100% privat di
              perangkat sendiri.
            </Text>
          </View>

          <View style={styles.featureList}>
            <GlassSurface variant="card" style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: selectedPreset.tint }]}>
                <CalendarHeart size={18} color={selectedPreset.accent} />
              </View>
              <View style={styles.featureTextBlock}>
                <Text style={[styles.featureTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
                  Kalender Visual & Streak
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.secondary, fontFamily: fonts.medium }]}
                >
                  Abadikan Daily PAP tiap hari dengan bingkai Polaroid, Film, atau Minimalis dan
                  jaga streak kenangan.
                </Text>
              </View>
            </GlassSurface>

            <GlassSurface variant="card" style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: selectedPreset.tint }]}>
                <ScanFace size={18} color={selectedPreset.accent} />
              </View>
              <View style={styles.featureTextBlock}>
                <Text style={[styles.featureTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
                  Foto Utuh & Fokus Wajah Otomatis
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.secondary, fontFamily: fonts.medium }]}
                >
                  Foto disimpan penuh tanpa dipotong, sementara preview & widget otomatis
                  menengahkan wajah.
                </Text>
              </View>
            </GlassSurface>

            <GlassSurface variant="card" style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: selectedPreset.tint }]}>
                <ShieldCheck size={18} color={selectedPreset.accent} />
              </View>
              <View style={styles.featureTextBlock}>
                <Text style={[styles.featureTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
                  Privat Offline · Ekspor Poster & PDF
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.secondary, fontFamily: fonts.medium }]}
                >
                  Tanpa akun wajib. Bebas ekspor kolase poster, kartu Polaroid, PDF bulanan, hingga
                  cadangan lokal.
                </Text>
              </View>
            </GlassSurface>
          </View>

          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              setStep('setup');
            }}
            accessibilityRole="button"
            style={[styles.primaryBtn, { backgroundColor: selectedPreset.accent }]}
          >
            <Text style={[styles.primaryBtnText, { fontFamily: fonts.bold }]}>
              Mulai Sekarang
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            setStep('welcome');
          }}
          style={[styles.backBtn, { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder }]}
        >
          <ArrowLeft size={15} color={colors.ink} />
          <Text style={[styles.backBtnText, { color: colors.ink, fontFamily: fonts.semiBold }]}>
            Kembali
          </Text>
        </Pressable>

        <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.extraBold }]}>
          Siapkan ruang pertamamu
        </Text>
        <Text style={[styles.subtitle, { color: colors.secondary, fontFamily: fonts.medium }]}>
          Semua pengaturan ini bisa diubah kapan saja lewat tab Ruang.
        </Text>

        <GlassSurface variant="card" style={styles.card}>
          <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Nama Panggilan Kamu
          </Text>
          <KalaTextInput
            previewLabel="Nama Panggilan"
            value={userName}
            onChangeText={setUserName}
            maxLength={MAX_SPACE_NAME_LENGTH}
            placeholder="Misal: Raka atau Kamu"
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

          <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Mode Space Pertama
          </Text>
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => handleSelectMode('personal')}
              style={[
                styles.modeBtn,
                {
                  backgroundColor:
                    spaceType === 'personal' ? selectedPreset.tint : colors.inputBg,
                  borderColor:
                    spaceType === 'personal' ? selectedPreset.accent : colors.glassBorder,
                },
              ]}
            >
              <Lock
                size={15}
                color={spaceType === 'personal' ? selectedPreset.accent : colors.secondary}
              />
              <Text
                style={[
                  styles.modeText,
                  {
                    color: spaceType === 'personal' ? selectedPreset.tintInk : colors.ink,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                Pribadi
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleSelectMode('couple')}
              style={[
                styles.modeBtn,
                {
                  backgroundColor:
                    spaceType === 'couple' ? selectedPreset.tint : colors.inputBg,
                  borderColor:
                    spaceType === 'couple' ? selectedPreset.accent : colors.glassBorder,
                },
              ]}
            >
              <Heart
                size={15}
                color={spaceType === 'couple' ? selectedPreset.accent : colors.secondary}
              />
              <Text
                style={[
                  styles.modeText,
                  {
                    color: spaceType === 'couple' ? selectedPreset.tintInk : colors.ink,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                Pasangan
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleSelectMode('circle')}
              style={[
                styles.modeBtn,
                {
                  backgroundColor:
                    spaceType === 'circle' ? selectedPreset.tint : colors.inputBg,
                  borderColor:
                    spaceType === 'circle' ? selectedPreset.accent : colors.glassBorder,
                },
              ]}
            >
              <Users
                size={15}
                color={spaceType === 'circle' ? selectedPreset.accent : colors.secondary}
              />
              <Text
                style={[
                  styles.modeText,
                  {
                    color: spaceType === 'circle' ? selectedPreset.tintInk : colors.ink,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                Circle / Pribadi
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Nama Space Pertama
          </Text>
          <KalaTextInput
            previewLabel="Nama Space Pertama"
            value={spaceName}
            onChangeText={setSpaceName}
            maxLength={MAX_SPACE_NAME_LENGTH}
            placeholder="Contoh: Kita Berdua"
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

          <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Tema Warna
          </Text>
          <View style={styles.themeRow}>
            {THEME_PRESETS.map((preset) => {
              const active = preset.id === themeId;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => {
                    triggerHaptic('selection');
                    setThemeId(preset.id);
                  }}
                  style={[
                    styles.themeChip,
                    {
                      backgroundColor: active ? preset.tint : colors.inputBg,
                      borderColor: active ? preset.accent : colors.glassBorder,
                    },
                  ]}
                >
                  <View style={[styles.themeDot, { backgroundColor: preset.accent }]} />
                  <Text
                    style={[
                      styles.themeName,
                      {
                        color: active ? preset.tintInk : colors.ink,
                        fontFamily: fonts.semiBold,
                      },
                    ]}
                  >
                    {preset.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </GlassSurface>

        <Pressable
          onPress={() => void handleStart('empty')}
          disabled={busyMode !== null}
          style={[styles.primaryBtn, { backgroundColor: selectedPreset.accent }]}
        >
          {busyMode === 'empty' ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={[styles.primaryBtnText, { fontFamily: fonts.bold }]}>
              Mulai Kosong (Foto Saya Sendiri)
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => void handleStart('sample')}
          disabled={busyMode !== null}
          style={[
            styles.secondaryBtn,
            { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
          ]}
        >
          {busyMode === 'sample' ? (
            <ActivityIndicator color={colors.ink} size="small" />
          ) : (
            <Text style={[styles.secondaryBtnText, { color: colors.ink, fontFamily: fonts.bold }]}>
              Mulai dengan Data Contoh
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

export const OnboardingModal = WelcomeOnboardingScreen;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  welcomeScroll: {
    paddingHorizontal: 22,
    paddingTop: 32,
    paddingBottom: 36,
  },
  heroCenter: {
    alignItems: 'center',
    marginBottom: 24,
  },
  appIconFrame: {
    width: 96,
    height: 96,
    borderRadius: 28,
    borderWidth: 3,
    overflow: 'hidden',
    marginBottom: 14,
  },
  heroIcon: {
    width: '100%',
    height: '100%',
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.7,
    textAlign: 'center',
    marginBottom: 8,
  },
  heroSub: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  featureList: {
    gap: 10,
    marginBottom: 22,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextBlock: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 13.5,
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 36,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 14,
  },
  backBtnText: {
    fontSize: 12.5,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 11.5,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.6,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  card: {
    padding: 16,
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    marginBottom: 6,
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10.5,
    fontSize: 14,
    marginBottom: 14,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 10,
  },
  modeText: {
    fontSize: 13,
  },
  themeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  themeDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  themeName: {
    fontSize: 12,
  },
  primaryBtn: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  secondaryBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 13.5,
  },
});
