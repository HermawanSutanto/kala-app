import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MapPin, Trash2 } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { FilterChip } from '@/components/ui/FilterChip';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { MAX_COMMENT_LENGTH, REACTION_EMOJIS } from '@/utils/constants';
import { formatIndonesianDate } from '@/utils/date.utils';
import { createCommentSchema } from '@/utils/validation.schemas';

export function PhotoStackModal() {
  const target = useAppStore((s) => s.photoStackTarget);
  const closePhotoStack = useAppStore((s) => s.closePhotoStack);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const photos = useAppStore((s) => s.photosBySpace[s.activeSpaceId] ?? []);
  const toggleSpecial = useAppStore((s) => s.toggleSpecial);
  const toggleReaction = useAppStore((s) => s.toggleReaction);
  const addComment = useAppStore((s) => s.addComment);
  const deletePap = useAppStore((s) => s.deletePap);
  const jumpToMapPhoto = useAppStore((s) => s.jumpToMapPhoto);
  const showToast = useAppStore((s) => s.showToast);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const dayPhotos = useMemo(() => {
    if (!target) return [];
    return photos
      .filter((p) => p.dateKey === target.dateKey)
      .sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
  }, [photos, target]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [commentText, setCommentText] = useState('');

  const translateX = useSharedValue(0);

  useEffect(() => {
    if (target) {
      const clamped = Math.max(0, Math.min(target.initialIndex, Math.max(0, dayPhotos.length - 1)));
      setCurrentIdx(clamped);
      setCommentText('');
      translateX.value = 0;
    }
  }, [target, dayPhotos.length, translateX]);

  const safeIdx = Math.max(0, Math.min(currentIdx, Math.max(0, dayPhotos.length - 1)));
  const photo = dayPhotos[safeIdx] ?? null;

  const advance = (dir: 1 | -1) => {
    if (dayPhotos.length <= 1) return;
    setCurrentIdx((prev) => (dir > 0 ? (prev + 1) % dayPhotos.length : (prev - 1 + dayPhotos.length) % dayPhotos.length));
    translateX.value = 0;
  };

  const panGesture = Gesture.Pan()
    .enabled(dayPhotos.length > 1)
    .activeOffsetX([-12, 12])
    .onUpdate((e) => {
      translateX.value = e.translationX;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 65) {
        const dir: 1 | -1 = e.translationX < 0 ? 1 : -1;
        translateX.value = withTiming(dir > 0 ? -360 : 360, { duration: 160 }, (done) => {
          if (done) {
            runOnJS(advance)(dir);
          }
        });
      } else {
        translateX.value = withSpring(0, { damping: 16, stiffness: 200 });
      }
    });

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { rotate: `${translateX.value * 0.045}deg` },
    ],
  }));

  if (!target || !photo || !activeSpace) return null;

  const handleSubmitComment = () => {
    const parsed = createCommentSchema.safeParse({ text: commentText });
    if (!parsed.success) {
      showToast(parsed.error.issues[0]?.message ?? 'Periksa komentar');
      return;
    }
    addComment(photo.id, parsed.data.text);
    setCommentText('');
  };

  const handleDelete = () => {
    Alert.alert('Hapus PAP Ini?', 'Foto akan dihapus permanen dari penyimpanan lokal perangkat.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          void deletePap(photo);
        },
      },
    ]);
  };

  return (
    <GlassModalSheet
      visible={Boolean(target)}
      onClose={closePhotoStack}
      title={formatIndonesianDate(target.dateKey)}
      subtitle={`${activeSpace.name} · ${
        dayPhotos.length > 1 ? `Foto ${safeIdx + 1} dari ${dayPhotos.length}` : 'PAP Harian'
      }`}
      headerRight={
        <View style={styles.headerActions}>
          <FilterChip
            label={photo.special ? 'Momen Spesial' : 'Tandai Spesial'}
            active={photo.special}
            compact
            onPress={() => toggleSpecial(photo.id)}
          />
          <Pressable
            onPress={handleDelete}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Hapus PAP"
            style={[
              styles.trashBtn,
              { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
            ]}
          >
            <Trash2 size={15} color={colors.secondary} />
          </Pressable>
        </View>
      }
    >
      {/* Layered Stack Stage */}
      <View style={styles.stackStage}>
        {dayPhotos.length > 2 ? (
          <View
            style={[
              styles.stackBack2,
              { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
            ]}
          />
        ) : null}
        {dayPhotos.length > 1 ? (
          <View
            style={[
              styles.stackBack1,
              { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
            ]}
          />
        ) : null}

        <GestureDetector gesture={panGesture}>
          <Animated.View style={[styles.stackCard, cardAnimStyle]}>
            <Image
              source={{ uri: resolvePhotoUri(photo.localPath) }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            <View style={styles.topMetaRow}>
              <View style={styles.metaBadge}>
                <Text style={[styles.metaBadgeText, { fontFamily: fonts.semiBold }]}>
                  {photo.senderName} · {photo.timeLabel}
                </Text>
              </View>
              <View style={styles.metaBadge}>
                <Text style={[styles.metaBadgeText, { fontFamily: fonts.semiBold }]}>
                  {photo.sizeLabel}
                </Text>
              </View>
            </View>
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.82)']}
              style={styles.captionBar}
            >
              <Text style={[styles.captionText, { fontFamily: fonts.semiBold }]}>
                {photo.caption}
              </Text>
            </LinearGradient>
          </Animated.View>
        </GestureDetector>
      </View>

      {dayPhotos.length > 1 ? (
        <View style={styles.stackNavRow}>
          <FilterChip label="Sebelumnya" compact onPress={() => advance(-1)} />
          <Text style={[styles.stackCounter, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Geser kartu ({safeIdx + 1}/{dayPhotos.length})
          </Text>
          <FilterChip label="Berikutnya" compact onPress={() => advance(1)} />
        </View>
      ) : null}

      {photo.location ? (
        <Pressable
          onPress={() => jumpToMapPhoto(photo.id)}
          style={[
            styles.locPill,
            { backgroundColor: spaceTheme.tint, borderColor: colors.glassBorder },
          ]}
        >
          <MapPin size={12} color={spaceTheme.accent} />
          <Text style={[styles.locPillText, { color: spaceTheme.tintInk, fontFamily: fonts.bold }]}>
            {photo.location.name} · Lihat di Peta
          </Text>
        </Pressable>
      ) : null}

      {/* Emoji Reactions */}
      <View style={styles.reactionBar}>
        {REACTION_EMOJIS.map((em) => {
          const active = photo.myReacts.includes(em);
          const count = photo.reactions[em] ?? 0;
          return (
            <Pressable
              key={em}
              onPress={() => toggleReaction(photo.id, em)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.reactBtn,
                {
                  backgroundColor: active ? spaceTheme.tint : colors.glassSurface,
                  borderColor: active ? spaceTheme.accent : colors.glassBorder,
                  transform: [{ scale: pressed ? 1.12 : 1 }],
                },
              ]}
            >
              <Text style={styles.reactEmoji}>{em}</Text>
              <Text
                style={[
                  styles.reactCount,
                  {
                    color: active ? spaceTheme.tintInk : colors.ink,
                    fontFamily: fonts.semiBold,
                  },
                ]}
              >
                {count}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Comments */}
      <ScrollView style={styles.commentList} nestedScrollEnabled>
        {photo.comments.length === 0 ? (
          <Text style={[styles.noComments, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Belum ada catatan atau komentar singkat.
          </Text>
        ) : (
          photo.comments.map((c) => (
            <View
              key={c.id}
              style={[styles.commentItem, { backgroundColor: colors.inputBg }]}
            >
              <Text style={[styles.commentText, { color: colors.ink, fontFamily: fonts.medium }]}>
                <Text style={{ fontFamily: fonts.bold }}>{c.authorName} </Text>
                {c.text}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.commentForm}>
        <TextInput
          value={commentText}
          onChangeText={setCommentText}
          maxLength={MAX_COMMENT_LENGTH}
          placeholder="Tulis catatan singkat..."
          placeholderTextColor={colors.tertiary}
          onSubmitEditing={handleSubmitComment}
          returnKeyType="send"
          style={[
            styles.commentInput,
            {
              backgroundColor: colors.inputBg,
              borderColor: colors.glassBorder,
              color: colors.ink,
              fontFamily: fonts.medium,
            },
          ]}
        />
        <Pressable
          onPress={handleSubmitComment}
          style={[styles.sendBtn, { backgroundColor: spaceTheme.accent }]}
        >
          <Text style={[styles.sendBtnText, { fontFamily: fonts.bold }]}>Kirim</Text>
        </Pressable>
      </View>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trashBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackStage: {
    height: 325,
    position: 'relative',
    marginBottom: 12,
  },
  stackBack2: {
    position: 'absolute',
    top: 14,
    left: 18,
    right: 18,
    bottom: -6,
    borderRadius: 24,
    borderWidth: 1,
    opacity: 0.55,
  },
  stackBack1: {
    position: 'absolute',
    top: 7,
    left: 9,
    right: 9,
    bottom: -3,
    borderRadius: 26,
    borderWidth: 1,
    opacity: 0.8,
  },
  stackCard: {
    flex: 1,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#141416',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    justifyContent: 'space-between',
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 11,
  },
  metaBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 20, 24, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  metaBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
  },
  captionBar: {
    paddingTop: 28,
    paddingHorizontal: 14,
    paddingBottom: 13,
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 13.5,
  },
  stackNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  stackCounter: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
  },
  locPillText: {
    fontSize: 11.5,
  },
  reactionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  reactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  reactEmoji: {
    fontSize: 13,
  },
  reactCount: {
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  commentList: {
    maxHeight: 96,
    marginBottom: 10,
  },
  noComments: {
    fontSize: 12,
    paddingVertical: 4,
  },
  commentItem: {
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginBottom: 5,
  },
  commentText: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  commentForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  commentInput: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 13,
  },
  sendBtn: {
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
  },
});
