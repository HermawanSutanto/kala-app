import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Sparkles } from 'lucide-react-native';

import { AstronautSvg } from '@/components/feedback/AstronautSvg';
import { ComedyFrogSvg } from '@/components/feedback/ComedyFrogSvg';
import { CuteGhostSvg } from '@/components/feedback/CuteGhostSvg';
import { KuyangSvg } from '@/components/feedback/KuyangSvg';
import { OrangeCatSvg } from '@/components/feedback/OrangeCatSvg';
import { SantaSleighSvg } from '@/components/feedback/SantaSleighSvg';
import { SnowmanFullSvg } from '@/components/feedback/SnowmanSvg';
import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { triggerHaptic } from '@/utils/haptics.utils';
import type { CalendarCharacterId } from '@/types/domain.types';

interface CalendarCharacterModalProps {
  visible: boolean;
  onClose: () => void;
}

export function CalendarCharacterModal({ visible, onClose }: CalendarCharacterModalProps) {
  const calendarCharacter = useAppStore((s) => s.calendarCharacter);
  const setCalendarCharacter = useAppStore((s) => s.setCalendarCharacter);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const handleSelect = (id: CalendarCharacterId) => {
    triggerHaptic('selection');
    setCalendarCharacter(id);
    onClose();
  };

  return (
    <GlassModalSheet
      visible={visible}
      onClose={onClose}
      title="Karakter Kalender"
      subtitle="Hiasi pojok kiri bawah kartu kalender dengan teman lucu"
    >
      <View style={styles.list}>
        <Pressable onPress={() => handleSelect('ghost')}>
          <GlassSurface
            variant="card"
            style={[
              styles.card,
              calendarCharacter === 'ghost' && {
                borderColor: spaceTheme.accent,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={[styles.previewBox, styles.nightPreview]}>
              <CuteGhostSvg size={42} mode="smile" showGlow />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}>
                Hantu Lucu 👻
              </Text>
              <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Diam manis di pojok kiri bawah kalender · ketuk untuk melihat animasi kejutan
              </Text>
            </View>
            {calendarCharacter === 'ghost' ? (
              <View style={[styles.checkCircle, { backgroundColor: spaceTheme.accent }]}>
                <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            ) : null}
          </GlassSurface>
        </Pressable>

        <Pressable onPress={() => handleSelect('kuyang')}>
          <GlassSurface
            variant="card"
            style={[
              styles.card,
              calendarCharacter === 'kuyang' && {
                borderColor: spaceTheme.accent,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={[styles.previewBox, styles.kuyangPreview]}>
              <KuyangSvg size={30} mode="roam" showGlow />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}>
                Kuyang 🏮
              </Text>
              <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Melayang di pojok kiri bawah kalender · ketuk untuk animasi mendekat &amp; zoom
              </Text>
            </View>
            {calendarCharacter === 'kuyang' ? (
              <View style={[styles.checkCircle, { backgroundColor: spaceTheme.accent }]}>
                <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            ) : null}
          </GlassSurface>
        </Pressable>

        <Pressable onPress={() => handleSelect('santa')}>
          <GlassSurface
            variant="card"
            style={[
              styles.card,
              calendarCharacter === 'santa' && {
                borderColor: spaceTheme.accent,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={[styles.previewBox, styles.santaPreview]}>
              <SantaSleighSvg width={48} height={22} compact />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}>
                Kereta Santa 🎅
              </Text>
              <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Terparkir di pojok kiri bawah · ketuk untuk lintas malam &amp; lempar kado
              </Text>
            </View>
            {calendarCharacter === 'santa' ? (
              <View style={[styles.checkCircle, { backgroundColor: spaceTheme.accent }]}>
                <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            ) : null}
          </GlassSurface>
        </Pressable>

        <Pressable onPress={() => handleSelect('astronaut')}>
          <GlassSurface
            variant="card"
            style={[
              styles.card,
              calendarCharacter === 'astronaut' && {
                borderColor: spaceTheme.accent,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={[styles.previewBox, styles.astroPreview]}>
              <AstronautSvg size={28} waveRight showThruster />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}>
                Astronot Melayang 👨‍🚀
              </Text>
              <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Melayang zero-G di pojok kiri bawah · ketuk untuk visor zoom kosmik
              </Text>
            </View>
            {calendarCharacter === 'astronaut' ? (
              <View style={[styles.checkCircle, { backgroundColor: spaceTheme.accent }]}>
                <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            ) : null}
          </GlassSurface>
        </Pressable>

        <Pressable onPress={() => handleSelect('cat')}>
          <GlassSurface
            variant="card"
            style={[
              styles.card,
              calendarCharacter === 'cat' && {
                borderColor: spaceTheme.accent,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={[styles.previewBox, styles.catPreview]}>
              <OrangeCatSvg size={42} mode="peek" compact />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}>
                Kucing Oranye 🐱
              </Text>
              <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Mengintip manis di pojok kiri bawah · ketuk untuk tepukan kaki empuk
              </Text>
            </View>
            {calendarCharacter === 'cat' ? (
              <View style={[styles.checkCircle, { backgroundColor: spaceTheme.accent }]}>
                <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            ) : null}
          </GlassSurface>
        </Pressable>

        <Pressable onPress={() => handleSelect('frog')}>
          <GlassSurface
            variant="card"
            style={[
              styles.card,
              calendarCharacter === 'frog' && {
                borderColor: spaceTheme.accent,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={[styles.previewBox, styles.frogPreview]}>
              <ComedyFrogSvg size={44} mode="idle" showLilyPad={false} />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}>
                Katak Komedi 🐸
              </Text>
              <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Nongkrong di pojok kiri bawah · ketuk untuk aksi tangkap lalat SPLAT!
              </Text>
            </View>
            {calendarCharacter === 'frog' ? (
              <View style={[styles.checkCircle, { backgroundColor: spaceTheme.accent }]}>
                <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            ) : null}
          </GlassSurface>
        </Pressable>

        <Pressable onPress={() => handleSelect('snowman')}>
          <GlassSurface
            variant="card"
            style={[
              styles.card,
              calendarCharacter === 'snowman' && {
                borderColor: spaceTheme.accent,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={[styles.previewBox, styles.snowmanPreview]}>
              <SnowmanFullSvg size={38} />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}>
                Snowman Bersin ⛄
              </Text>
              <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Berdiri imut di pojok kiri bawah · ketuk untuk bersin HATCHIII! ke kaca
              </Text>
            </View>
            {calendarCharacter === 'snowman' ? (
              <View style={[styles.checkCircle, { backgroundColor: spaceTheme.accent }]}>
                <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            ) : null}
          </GlassSurface>
        </Pressable>

        <Pressable onPress={() => handleSelect('none')}>
          <GlassSurface
            variant="card"
            style={[
              styles.card,
              calendarCharacter === 'none' && {
                borderColor: spaceTheme.accent,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={[styles.previewBox, { backgroundColor: colors.inputBg }]}>
              <Sparkles size={20} color={colors.secondary} />
            </View>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}>
                Tanpa Karakter
              </Text>
              <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Tampilan kalender bersih tanpa ikon dekoratif tambahan
              </Text>
            </View>
            {calendarCharacter === 'none' ? (
              <View style={[styles.checkCircle, { backgroundColor: spaceTheme.accent }]}>
                <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
              </View>
            ) : null}
          </GlassSurface>
        </Pressable>
      </View>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  previewBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nightPreview: {
    backgroundColor: '#13162d',
  },
  kuyangPreview: {
    backgroundColor: '#1a0a16',
  },
  santaPreview: {
    backgroundColor: '#0b1633',
  },
  astroPreview: {
    backgroundColor: '#09102c',
  },
  catPreview: {
    backgroundColor: '#2b1c3d',
  },
  frogPreview: {
    backgroundColor: '#0f3b38',
  },
  snowmanPreview: {
    backgroundColor: '#132a4f',
  },
  texts: {
    flex: 1,
  },
  title: {
    fontSize: 14,
  },
  sub: {
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 2,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
