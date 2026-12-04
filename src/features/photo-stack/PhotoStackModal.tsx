import React, { useMemo, useRef, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { MapPin, Maximize2, Pencil, Share2, Trash2, X } from 'lucide-react-native';

import { ReactionFloatOverlay } from '@/components/feedback/ReactionFloatOverlay';
import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { FilterChip } from '@/components/ui/FilterChip';
import { FullScreenImageModal } from '@/components/ui/FullScreenImageModal';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import {
  saveOriginalPhotoToGallery,
  savePhotoCardToGallery,
  sharePhotoCardImage,
} from '@/services/recapExport.service';
import { useAppStore } from '@/store/useAppStore';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import {
  JAKARTA_PLACES,
  MAX_CAPTION_LENGTH,
  MAX_COMMENT_LENGTH,
  MOOD_TAGS,
  REACTION_EMOJIS,
  SPECIAL_STICKERS,
} from '@/utils/constants';
import { formatIndonesianDate } from '@/utils/date.utils';
import { clampFocal, getFaceSmartLabel, getPhotoContentPosition } from '@/utils/face.utils';
import { triggerHaptic } from '@/utils/haptics.utils';
import { getActiveReactionEmojis } from '@/utils/reaction.utils';
import { createCommentSchema } from '@/utils/validation.schemas';
import type { PapMoodTag, PhotoLocation, ReactionEmoji } from '@/types/domain.types';

export function PhotoStackModal() {
  const target = useAppStore((s) => s.photoStackTarget);
  const activeSpaceId = useAppStore((s) => s.activeSpaceId);

  if (!target) return null;

  return (
    <PhotoStackModalContent
      key={`${activeSpaceId}-${target.dateKey}-${target.initialIndex}`}
      dateKey={target.dateKey}
      initialIndex={target.initialIndex}
    />
  );
}

function PhotoStackModalContent({
  dateKey,
  initialIndex,
}: {
  dateKey: string;
  initialIndex: number;
}) {
  const target = useAppStore((s) => s.photoStackTarget);
  const closePhotoStack = useAppStore((s) => s.closePhotoStack);
  const spaces = useAppStore((s) => s.spaces);
  const viewAllSpaces = useAppStore((s) => s.viewAllSpaces);
  const photosBySpace = useAppStore((s) => s.photosBySpace);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const photos = useMemo(
    () =>
      viewAllSpaces
        ? spaces.flatMap((sp) => photosBySpace[sp.id] ?? [])
        : photosBySpace[activeSpace?.id ?? ''] ?? [],
    [viewAllSpaces, spaces, photosBySpace, activeSpace?.id]
  );
  const toggleSpecial = useAppStore((s) => s.toggleSpecial);
  const toggleReaction = useAppStore((s) => s.toggleReaction);
  const addComment = useAppStore((s) => s.addComment);
  const deleteComment = useAppStore((s) => s.deleteComment);
  const updatePapDetails = useAppStore((s) => s.updatePapDetails);
  const deletePap = useAppStore((s) => s.deletePap);
  const triggerCloudSync = useAppStore((s) => s.triggerCloudSync);
  const jumpToMapPhoto = useAppStore((s) => s.jumpToMapPhoto);
  const showToast = useAppStore((s) => s.showToast);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const dayPhotos = useMemo(() => {
    return photos
      .filter((p) => p.dateKey === dateKey)
      .sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
  }, [photos, dateKey]);

  const initialClamped = Math.max(0, Math.min(initialIndex, Math.max(0, dayPhotos.length - 1)));
  const initialActiveReacts = dayPhotos[initialClamped]
    ? getActiveReactionEmojis(dayPhotos[initialClamped])
    : [];
  const [currentIdx, setCurrentIdx] = useState(initialClamped);
  const [stageWidth, setStageWidth] = useState(300);
  const [reactBurstNonce, setReactBurstNonce] = useState(initialActiveReacts.length > 0 ? 1 : 0);
  const [reactBurstEmojis, setReactBurstEmojis] = useState<ReactionEmoji[]>(initialActiveReacts);
  const [commentText, setCommentText] = useState('');
  const [editingPap, setEditingPap] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [editLocation, setEditLocation] = useState<PhotoLocation | null>(null);
  const [editSticker, setEditSticker] = useState<string | null>(null);
  const [editFocalX, setEditFocalX] = useState(0.5);
  const [editFocalY, setEditFocalY] = useState(0.5);
  const [editMoodTag, setEditMoodTag] = useState<PapMoodTag | null>(null);
  const [refocusSize, setRefocusSize] = useState({ width: 260, height: 140 });
  const [fitFull, setFitFull] = useState(true);
  const [fullScreenOpen, setFullScreenOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [shareBusy, setShareBusy] = useState<'share' | 'save' | 'raw' | null>(null);
  const cardShotRef = useRef<ViewShotRef>(null);

  const translateX = useSharedValue(0);

  const safeIdx = Math.max(0, Math.min(currentIdx, Math.max(0, dayPhotos.length - 1)));
  const photo = dayPhotos[safeIdx] ?? null;

  const advance = (dir: 1 | -1) => {
    if (dayPhotos.length <= 1) return;
    triggerHaptic('light');
    setEditingPap(false);
    const nextIdx =
      dir > 0
        ? (safeIdx + 1) % dayPhotos.length
        : (safeIdx - 1 + dayPhotos.length) % dayPhotos.length;
    setCurrentIdx(nextIdx);
    const nextPhoto = dayPhotos[nextIdx];
    const nextActive = nextPhoto ? getActiveReactionEmojis(nextPhoto) : [];
    if (nextActive.length > 0) {
      setReactBurstEmojis(nextActive);
      setReactBurstNonce((n) => n + 1);
    }
    translateX.set(0);
  };

  const panGesture = Gesture.Pan()
    .enabled(dayPhotos.length > 1 && !editingPap)
    .activeOffsetX([-12, 12])
    .onUpdate((e) => {
      translateX.set(e.translationX);
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 65) {
        const dir: 1 | -1 = e.translationX < 0 ? 1 : -1;
        translateX.set(
          withTiming(dir > 0 ? -360 : 360, { duration: 160 }, (done) => {
            if (done) {
              runOnJS(advance)(dir);
            }
          })
        );
      } else {
        translateX.set(withSpring(0, { damping: 16, stiffness: 200 }));
      }
    });

  const tapGesture = Gesture.Tap()
    .enabled(!editingPap)
    .maxDuration(250)
    .onEnd((_e, success) => {
      if (success) {
        runOnJS(setFullScreenOpen)(true);
      }
    });

  const stageGesture = Gesture.Exclusive(panGesture, tapGesture);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { rotate: `${translateX.value * 0.045}deg` },
    ],
  }));

  if (!target || !photo || !activeSpace) return null;

  const startEditingPap = () => {
    setEditCaption(photo.caption);
    setEditLocation(photo.location);
    setEditSticker(photo.sticker ?? (photo.special ? '✨' : null));
    setEditFocalX(photo.focalX ?? 0.5);
    setEditFocalY(photo.focalY ?? 0.5);
    setEditMoodTag(photo.moodTag ?? null);
    setEditingPap(true);
  };

  const photoSpace = spaces.find((sp) => sp.id === photo.spaceId) ?? activeSpace;
  const photoSpaceTheme = getSpaceThemePreset(photoSpace.themeId);

  const handleSaveEdit = () => {
    updatePapDetails({
      photoId: photo.id,
      caption: editCaption,
      location: editLocation,
      sticker: photo.special ? editSticker || '✨' : null,
      focalX: editFocalX,
      focalY: editFocalY,
      moodTag: editMoodTag,
    });
    setEditingPap(false);
    triggerHaptic('success');
  };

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
    Alert.alert(
      'Pindahkan ke Baru Dihapus?',
      'Foto dapat dipulihkan dalam 30 hari dari menu Baru Dihapus di tab Ruang.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            void deletePap(photo);
          },
        },
      ]
    );
  };

  const handleSharePolaroid = async () => {
    setShareBusy('share');
    try {
      const res = await sharePhotoCardImage({
        photo,
        space: photoSpace ?? activeSpace,
        viewRef: cardShotRef,
      });
      if (!res.ok) {
        showToast(res.reason ?? 'Gagal membagikan kartu foto');
      }
    } catch {
      showToast('Gagal membagikan kartu foto');
    } finally {
      setShareBusy(null);
    }
  };

  const handleSavePolaroid = async () => {
    setShareBusy('save');
    try {
      const res = await savePhotoCardToGallery({
        photo,
        space: photoSpace ?? activeSpace,
        viewRef: cardShotRef,
      });
      if (res.ok) {
        showToast('Kartu Polaroid disimpan ke Galeri (Pictures/Kala)');
        setShareCardOpen(false);
      } else {
        showToast(res.reason ?? 'Gagal menyimpan kartu foto');
      }
    } catch {
      showToast('Gagal menyimpan kartu foto ke Galeri');
    } finally {
      setShareBusy(null);
    }
  };

  const handleSaveOriginal = async () => {
    setShareBusy('raw');
    try {
      const res = await saveOriginalPhotoToGallery(photo);
      if (res.ok) {
        showToast('Foto asli disimpan ke Galeri');
        setShareCardOpen(false);
      } else {
        showToast(res.reason ?? 'Gagal menyimpan foto asli ke Galeri');
      }
    } catch {
      showToast('Gagal menyimpan foto asli ke Galeri');
    } finally {
      setShareBusy(null);
    }
  };

  const faceLabel = getFaceSmartLabel(photo.faceCount ?? 0, photo.smileScore ?? 0);
  const moodSpec = photo.moodTag
    ? MOOD_TAGS.find((m) => m.id === photo.moodTag) ?? null
    : null;

  return (
    <>
      <GlassModalSheet
      visible={Boolean(target)}
      onClose={closePhotoStack}
      title={formatIndonesianDate(target.dateKey)}
      subtitle={`${photoSpace?.name ?? activeSpace.name} · ${
        dayPhotos.length > 1 ? `Foto ${safeIdx + 1} dari ${dayPhotos.length}` : 'PAP Harian'
      }`}
      headerRight={
        <View style={styles.headerActions}>
          <FilterChip
            label={photo.special ? 'Momen Spesial' : 'Tandai Spesial'}
            active={photo.special}
            compact
            onPress={() => {
              triggerHaptic('medium');
              toggleSpecial(photo.id);
            }}
          />
          <Pressable
            onPress={() => {
              setShareCardOpen((v) => !v);
              setEditingPap(false);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Bagikan atau simpan kartu foto"
            style={[
              styles.iconBtn,
              {
                backgroundColor: shareCardOpen ? spaceTheme.tint : colors.glassSurface,
                borderColor: shareCardOpen ? spaceTheme.accent : colors.glassBorder,
              },
            ]}
          >
            <Share2 size={14} color={shareCardOpen ? spaceTheme.accent : colors.secondary} />
          </Pressable>
          <Pressable
            onPress={() => {
              if (editingPap) {
                setEditingPap(false);
              } else {
                setShareCardOpen(false);
                startEditingPap();
              }
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Edit detail PAP"
            style={[
              styles.iconBtn,
              {
                backgroundColor: editingPap ? spaceTheme.tint : colors.glassSurface,
                borderColor: editingPap ? spaceTheme.accent : colors.glassBorder,
              },
            ]}
          >
            <Pencil size={14} color={editingPap ? spaceTheme.accent : colors.secondary} />
          </Pressable>
          <Pressable
            onPress={handleDelete}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Hapus PAP"
            style={[
              styles.iconBtn,
              { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
            ]}
          >
            <Trash2 size={14} color={colors.secondary} />
          </Pressable>
        </View>
      }
    >
      {shareCardOpen ? (
        <GlassSurface variant="card" style={styles.editPanel}>
          <Text style={[styles.editLabel, { color: colors.secondary, fontFamily: fonts.bold }]}>
            Kartu Kenangan Polaroid
          </Text>
          <ViewShot ref={cardShotRef} options={{ format: 'png', quality: 1 }}>
            <View collapsable={false} style={styles.polaroidFrame}>
              <View style={styles.polaroidImageBox}>
                {resolvePhotoUri(photo.localPath) ? (
                  <Image
                    key={`${photo.id}-p-v${photo.localMediaVersion ?? 0}`}
                    source={{ uri: resolvePhotoUri(photo.localPath) }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    contentPosition={getPhotoContentPosition(photo.focalX, photo.focalY)}
                  />
                ) : (
                  <View style={styles.loadingFill}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                )}
              </View>
              <View style={styles.polaroidMetaRow}>
                <Text style={[styles.polaroidDate, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
                  {formatIndonesianDate(photo.dateKey)}
                </Text>
                <Text style={[styles.polaroidSpace, { color: '#6E6E73', fontFamily: fonts.semiBold }]}>
                  {photoSpace?.name ?? activeSpace.name}
                </Text>
              </View>
              <Text
                numberOfLines={2}
                style={[styles.polaroidCaption, { color: '#1C1C1E', fontFamily: fonts.semiBold }]}
              >
                {photo.caption}
              </Text>
            </View>
          </ViewShot>
          <View style={styles.editActions}>
            <Pressable
              onPress={() => void handleSharePolaroid()}
              disabled={shareBusy !== null}
              style={[
                styles.editCancelBtn,
                { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
              ]}
            >
              {shareBusy === 'share' ? (
                <ActivityIndicator size="small" color={colors.ink} />
              ) : (
                <Text style={[styles.editCancelText, { color: colors.ink, fontFamily: fonts.bold }]}>
                  Bagikan
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={() => void handleSavePolaroid()}
              disabled={shareBusy !== null}
              style={[styles.editSaveBtn, { backgroundColor: spaceTheme.accent }]}
            >
              {shareBusy === 'save' ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={[styles.editSaveText, { fontFamily: fonts.bold }]}>
                  Simpan Polaroid
                </Text>
              )}
            </Pressable>
          </View>
          <Pressable
            onPress={() => void handleSaveOriginal()}
            disabled={shareBusy !== null}
            style={[
              styles.saveOriginalBtn,
              { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
            ]}
          >
            {shareBusy === 'raw' ? (
              <ActivityIndicator size="small" color={colors.ink} />
            ) : (
              <Text style={[styles.editCancelText, { color: colors.ink, fontFamily: fonts.bold }]}>
                Simpan Foto Asli ke Galeri
              </Text>
            )}
          </Pressable>
        </GlassSurface>
      ) : null}

      {/* Inline Edit PAP Panel */}
      {editingPap ? (
        <GlassSurface variant="card" style={styles.editPanel}>
          <Text style={[styles.editLabel, { color: colors.secondary, fontFamily: fonts.bold }]}>
            Edit Catatan, Lokasi & Stiker
          </Text>
          <KalaTextInput
            previewLabel="Edit Catatan PAP"
            value={editCaption}
            onChangeText={setEditCaption}
            maxLength={MAX_CAPTION_LENGTH}
            placeholder="Tulis catatan singkat..."
            placeholderTextColor={colors.tertiary}
            style={[
              styles.editInput,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.glassBorder,
                color: colors.ink,
                fontFamily: fonts.medium,
              },
            ]}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.editRow}
          >
            <FilterChip
              label="Tanpa lokasi"
              active={editLocation === null}
              compact
              onPress={() => setEditLocation(null)}
            />
            {JAKARTA_PLACES.map((pl) => (
              <FilterChip
                key={pl.id}
                label={pl.shortName}
                active={editLocation?.id === pl.id}
                compact
                onPress={() => setEditLocation(pl)}
              />
            ))}
          </ScrollView>

          {photo.special ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.editRow}
            >
              {SPECIAL_STICKERS.map((st) => {
                const active = (editSticker || '✨') === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => setEditSticker(st)}
                    style={[
                      styles.stickerBtn,
                      {
                        backgroundColor: active ? spaceTheme.tint : colors.pillMutedBg,
                        borderColor: active ? spaceTheme.accent : 'transparent',
                      },
                    ]}
                  >
                    <Text style={styles.stickerChar}>{st}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.editRow}
          >
            {MOOD_TAGS.map((m) => (
              <FilterChip
                key={m.id}
                label={`${m.emoji} ${m.label}`}
                active={editMoodTag === m.id}
                compact
                onPress={() => setEditMoodTag((prev) => (prev === m.id ? null : m.id))}
              />
            ))}
          </ScrollView>

          <View style={styles.refocusHeader}>
            <Text style={[styles.refocusTitle, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
              Ketuk foto untuk atur fokus preview
            </Text>
            <Pressable
              onPress={() => {
                setEditFocalX(0.5);
                setEditFocalY(0.5);
              }}
            >
              <Text style={[styles.refocusReset, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
                Reset Tengah
              </Text>
            </Pressable>
          </View>

          <Pressable
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              if (width > 0 && height > 0) setRefocusSize({ width, height });
            }}
            onPress={(e) => {
              const nx = clampFocal(e.nativeEvent.locationX / Math.max(1, refocusSize.width));
              const ny = clampFocal(e.nativeEvent.locationY / Math.max(1, refocusSize.height));
              triggerHaptic('selection');
              setEditFocalX(nx);
              setEditFocalY(ny);
            }}
            style={styles.refocusBox}
          >
            {resolvePhotoUri(photo.localPath) ? (
              <Image
                key={`${photo.id}-r-v${photo.localMediaVersion ?? 0}`}
                source={{ uri: resolvePhotoUri(photo.localPath) }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                contentPosition={getPhotoContentPosition(editFocalX, editFocalY)}
              />
            ) : (
              <View style={styles.loadingFill}>
                <ActivityIndicator size="small" color="#FFFFFF" />
              </View>
            )}
            <View
              pointerEvents="none"
              style={[
                styles.refocusCrosshair,
                {
                  borderColor: spaceTheme.accent,
                  left: `${Math.round(editFocalX * 100)}%`,
                  top: `${Math.round(editFocalY * 100)}%`,
                },
              ]}
            />
          </Pressable>

          <View style={styles.editActions}>
            <Pressable
              onPress={() => setEditingPap(false)}
              style={[
                styles.editCancelBtn,
                { backgroundColor: colors.glassSurface, borderColor: colors.glassBorder },
              ]}
            >
              <Text style={[styles.editCancelText, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Batal
              </Text>
            </Pressable>
            <Pressable
              onPress={handleSaveEdit}
              style={[styles.editSaveBtn, { backgroundColor: spaceTheme.accent }]}
            >
              <Text style={[styles.editSaveText, { fontFamily: fonts.bold }]}>Simpan Detail</Text>
            </Pressable>
          </View>
        </GlassSurface>
      ) : null}

      {/* Layered Stack Stage */}
      <View
        style={styles.stackStage}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) setStageWidth(w);
        }}
      >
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

        <GestureDetector gesture={stageGesture}>
          <Animated.View style={[styles.stackCard, cardAnimStyle]}>
            {resolvePhotoUri(photo.localPath) ? (
              <Image
                key={`${photo.id}-v${photo.localMediaVersion ?? 0}`}
                source={{ uri: resolvePhotoUri(photo.localPath) }}
                style={StyleSheet.absoluteFill}
                contentFit={fitFull ? 'contain' : 'cover'}
                contentPosition={
                  fitFull ? 'center' : getPhotoContentPosition(photo.focalX, photo.focalY)
                }
                cachePolicy="memory-disk"
              />
            ) : (
              <View style={styles.loadingFill}>
                <ActivityIndicator size="large" color="#FFFFFF" />
              </View>
            )}
            <View style={styles.topMetaRow}>
              <View style={styles.metaBadge}>
                {viewAllSpaces && photoSpace ? (
                  <View
                    style={[styles.spaceMetaDot, { backgroundColor: photoSpaceTheme.accent }]}
                  />
                ) : null}
                <Text style={[styles.metaBadgeText, { fontFamily: fonts.semiBold }]}>
                  {viewAllSpaces && photoSpace ? `${photoSpace.name} · ` : ''}
                  {photo.senderName} · {photo.timeLabel}
                </Text>
              </View>
              <View style={styles.topRightBadges}>
                {photo.syncStatus === 'pending_sync' ? (
                  <Pressable
                    onPress={() => {
                      showToast('Menyinkronkan foto...');
                      void triggerCloudSync();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Foto menunggu sinkronisasi, ketuk untuk sinkronkan"
                    style={styles.metaBadge}
                  >
                    <View style={styles.pendingDot} />
                    <Text style={[styles.metaBadgeText, { fontFamily: fonts.bold }]}>
                      Antre sync
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setFitFull((v) => !v)}
                  style={styles.metaBadge}
                >
                  <Text style={[styles.metaBadgeText, { fontFamily: fonts.bold }]}>
                    {fitFull ? 'Penuh' : 'Auto-Fokus'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setFullScreenOpen(true)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel="Buka foto layar penuh"
                  style={styles.expandBadge}
                >
                  <Maximize2 size={13} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.82)']}
              style={styles.captionBar}
            >
              {faceLabel || moodSpec ? (
                <Text style={[styles.faceMetaText, { fontFamily: fonts.bold }]}>
                  {[faceLabel, moodSpec ? `${moodSpec.emoji} ${moodSpec.label}` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              ) : null}
              <Text style={[styles.captionText, { fontFamily: fonts.semiBold }]}>
                {photo.caption}
              </Text>
            </LinearGradient>
          </Animated.View>
        </GestureDetector>
        <ReactionFloatOverlay
          emojis={reactBurstEmojis}
          burstNonce={reactBurstNonce}
          stageWidth={stageWidth}
        />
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
              onPress={() => {
                triggerHaptic('light');
                toggleReaction(photo.id, em);
                if (!active) {
                  setReactBurstEmojis([em]);
                  setReactBurstNonce((n) => n + 1);
                }
              }}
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
              <Pressable
                onPress={() => deleteComment(photo.id, c.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Hapus komentar"
              >
                <X size={13} color={colors.tertiary} />
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.commentForm}>
        <KalaTextInput
          previewLabel="Komentar PAP"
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

    <FullScreenImageModal
      visible={fullScreenOpen}
      uri={resolvePhotoUri(photo.localPath, photo.remoteUrl)}
      title={formatIndonesianDate(photo.dateKey)}
      subtitle={`${photo.senderName} · ${photo.timeLabel} · ${photo.sizeLabel}`}
      caption={photo.caption}
      onClose={() => setFullScreenOpen(false)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPanel: {
    padding: 12,
    marginBottom: 12,
  },
  editLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  editInput: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 8,
  },
  editRow: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 8,
  },
  stickerBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerChar: {
    fontSize: 15,
  },
  editActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  editCancelBtn: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  editCancelText: {
    fontSize: 12.5,
  },
  editSaveBtn: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 9,
    alignItems: 'center',
  },
  editSaveText: {
    color: '#FFFFFF',
    fontSize: 12.5,
  },
  saveOriginalBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 9,
    alignItems: 'center',
    marginTop: 8,
  },
  stackStage: {
    height: 320,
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
    justifyContent: 'space-between',
  },
  loadingFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 11,
    gap: 6,
  },
  topRightBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  expandBadge: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 20, 24, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  faceMetaText: {
    color: '#FFD166',
    fontSize: 11,
    marginBottom: 2,
  },
  polaroidFrame: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
  },
  polaroidImageBox: {
    height: 190,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#141416',
    marginBottom: 8,
  },
  polaroidMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  polaroidDate: {
    fontSize: 11,
  },
  polaroidSpace: {
    fontSize: 10.5,
  },
  polaroidCaption: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 20, 24, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  spaceMetaDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  pendingDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: '#F59E0B',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginBottom: 5,
  },
  commentText: {
    flex: 1,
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
  refocusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 6,
  },
  refocusTitle: {
    fontSize: 11.5,
  },
  refocusReset: {
    fontSize: 11.5,
  },
  refocusBox: {
    height: 132,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#141416',
    marginBottom: 10,
    position: 'relative',
  },
  refocusCrosshair: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 999,
    borderWidth: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    marginLeft: -12,
    marginTop: -12,
  },
});
