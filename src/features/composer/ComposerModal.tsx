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
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Camera, ImagePlus, Layers, MapPin, Sparkles } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { FilterChip } from '@/components/ui/FilterChip';
import { FullScreenImageModal } from '@/components/ui/FullScreenImageModal';
import { IosSwitch } from '@/components/ui/IosSwitch';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import {
  detectFacesOnImage,
  type FaceDetectionResult,
} from '@/services/faceDetection.service';
import { useAppStore } from '@/store/useAppStore';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import {
  JAKARTA_PLACES,
  MAX_CAPTION_LENGTH,
  MOOD_TAGS,
  SAMPLE_PHOTO_ASSETS,
  SPECIAL_STICKERS,
  type SamplePhotoAsset,
} from '@/utils/constants';
import { formatIndonesianDate, getTodayDateKey } from '@/utils/date.utils';
import { extractExifCoordinates, extractExifDateKey } from '@/utils/exif.utils';
import { getFaceSmartLabel, getPhotoContentPosition } from '@/utils/face.utils';
import { createPapSchema } from '@/utils/validation.schemas';
import type { PapMoodTag, PhotoLocation } from '@/types/domain.types';

export function ComposerModal() {
  const visible = useAppStore((s) => s.composerOpen);
  const prefillPrompt = useAppStore((s) => s.composerPrefillPrompt);
  const composerDateKey = useAppStore((s) => s.composerDateKey);
  const activeSpaceId = useAppStore((s) => s.activeSpaceId);

  if (!visible) return null;

  return (
    <ComposerModalContent
      key={`${activeSpaceId}-${composerDateKey ?? 'today'}-${prefillPrompt ?? ''}`}
      initialSpaceId={activeSpaceId}
      prefillPrompt={prefillPrompt}
      composerDateKey={composerDateKey}
    />
  );
}

function ComposerModalContent({
  initialSpaceId,
  prefillPrompt,
  composerDateKey,
}: {
  initialSpaceId: string;
  prefillPrompt: string | null;
  composerDateKey: string | null;
}) {
  const closeComposer = useAppStore((s) => s.closeComposer);
  const spaces = useAppStore((s) => s.spaces);
  const submitPap = useAppStore((s) => s.submitPap);
  const submitBatchPaps = useAppStore((s) => s.submitBatchPaps);
  const showToast = useAppStore((s) => s.showToast);

  const [targetSpaceId, setTargetSpaceId] = useState(initialSpaceId);
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [sampleKey, setSampleKey] = useState<SamplePhotoAsset['key'] | null>(null);
  const [showSampleStrip, setShowSampleStrip] = useState(false);
  const [caption, setCaption] = useState(prefillPrompt ? `Jawab prompt: ${prefillPrompt}` : '');
  const [moodTag, setMoodTag] = useState<PapMoodTag | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<PhotoLocation | null>(
    JAKARTA_PLACES[1] ?? null
  );
  const [special, setSpecial] = useState(false);
  const [sticker, setSticker] = useState<string>('✨');
  const [submitting, setSubmitting] = useState(false);
  const [batchProgress, setBatchProgress] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [previewFull, setPreviewFull] = useState(false);
  const [fullScreenPreview, setFullScreenPreview] = useState(false);
  const [analyzingFace, setAnalyzingFace] = useState(false);
  const [faceMeta, setFaceMeta] = useState<FaceDetectionResult>({
    faceCount: 0,
    focalX: 0.5,
    focalY: 0.5,
    smileScore: 0,
    hasSmile: false,
  });
  const [detectedDateKey, setDetectedDateKey] = useState<string | null>(null);
  const [effectiveDateKey, setEffectiveDateKey] = useState<string | null>(composerDateKey);
  const visible = true;

  const targetSpace = spaces.find((s) => s.id === targetSpaceId) ?? spaces[0];
  const targetTheme = getSpaceThemePreset(targetSpace?.themeId ?? 'terracotta');
  const { colors, fonts } = useAppTheme(targetSpace?.themeId);

  if (!targetSpace) return null;

  const sizeText = targetSpace.hdQuality
    ? 'HD Original · ~1.4 MB'
    : 'Kompresi otomatis WebP · ~142 KB';

  const activeSample = sampleKey
    ? SAMPLE_PHOTO_ASSETS.find((s) => s.key === sampleKey) ?? null
    : null;
  const hasSelectedPhoto = Boolean(pickedUri || activeSample);

  const processPickedAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    setPickedUri(asset.uri);
    setSampleKey(null);
    setAnalyzingFace(true);

    const exif = asset.exif as Record<string, unknown> | undefined;
    if (exif && !composerDateKey) {
      const exifDate = extractExifDateKey(exif);
      if (exifDate && exifDate <= getTodayDateKey()) {
        setDetectedDateKey(exifDate);
      } else {
        setDetectedDateKey(null);
      }
    } else {
      setDetectedDateKey(null);
    }

    const exifCoords = exif ? extractExifCoordinates(exif) : null;
    if (exifCoords) {
      let placeLabel = 'Lokasi Foto EXIF';
      let shortLabel = 'Lokasi Foto';
      try {
        const rev = await Location.reverseGeocodeAsync(exifCoords);
        const first = rev[0];
        if (first) {
          const area = first.district || first.subregion || first.city || 'Lokasi Foto';
          const city = first.city || first.region || '';
          shortLabel = area;
          placeLabel = city && city !== area ? `${area} · ${city}` : area;
        }
      } catch {
        // Offline reverse geocode fallback
      }
      setSelectedLocation({
        id: `exif-${Date.now()}`,
        name: placeLabel,
        shortName: shortLabel,
        latitude: exifCoords.latitude,
        longitude: exifCoords.longitude,
      });
      showToast(`Lokasi foto terdeteksi: ${shortLabel}`);
    }

    try {
      const detected = await detectFacesOnImage(asset.uri);
      setFaceMeta(detected);
    } finally {
      setAnalyzingFace(false);
    }
  };

  const handleOpenCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast('Izin kamera diperlukan untuk mengambil foto PAP');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
      exif: true,
    });
    if (!result.canceled && result.assets[0]) {
      await processPickedAsset(result.assets[0]);
    }
  };

  const handlePickGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Izin galeri diperlukan untuk memilih foto');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
      exif: true,
    });
    if (!result.canceled && result.assets[0]) {
      await processPickedAsset(result.assets[0]);
    }
  };

  const handleBatchImportGallery = async () => {
    if (submitting || batchProgress) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Izin galeri diperlukan untuk mengimpor banyak foto');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 12,
      quality: 0.9,
      exif: true,
    });
    if (result.canceled || result.assets.length === 0) return;

    const today = getTodayDateKey();
    const fallbackDate = effectiveDateKey || today;
    const items: {
      spaceId: string;
      sourceUri: string;
      dateKey: string;
      location: PhotoLocation | null;
      focalX: number;
      focalY: number;
      faceCount: number;
      smileScore: number;
      caption?: string;
    }[] = [];

    try {
      for (let i = 0; i < result.assets.length; i += 1) {
        const asset = result.assets[i]!;
        setBatchProgress(`Memproses ${i + 1}/${result.assets.length}...`);
        const exif = asset.exif as Record<string, unknown> | undefined;
        const rawDate = exif ? extractExifDateKey(exif) : null;
        const dateKey = rawDate && rawDate <= today ? rawDate : fallbackDate;

        let loc: PhotoLocation | null = selectedLocation;
        const coords = exif ? extractExifCoordinates(exif) : null;
        if (coords) {
          loc = {
            id: `exif-batch-${Date.now()}-${i}`,
            name: 'Lokasi Foto EXIF',
            shortName: 'Lokasi EXIF',
            latitude: coords.latitude,
            longitude: coords.longitude,
          };
        }

        const face = await detectFacesOnImage(asset.uri);
        items.push({
          spaceId: targetSpace.id,
          sourceUri: asset.uri,
          dateKey,
          location: loc,
          focalX: face.focalX,
          focalY: face.focalY,
          faceCount: face.faceCount,
          smileScore: face.smileScore,
          caption: caption.trim() || 'Impor kenangan',
        });
      }
      setBatchProgress('Menyimpan ke kalender...');
      await submitBatchPaps(items);
    } finally {
      setBatchProgress(null);
    }
  };

  const handleUseCurrentGps = async () => {
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        showToast('Izin lokasi ditolak, gunakan pilihan tempat atau Tanpa lokasi');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      let placeLabel = 'Lokasi Saat Ini';
      let shortLabel = 'Sekitarmu';
      try {
        const rev = await Location.reverseGeocodeAsync({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        const first = rev[0];
        if (first) {
          const area = first.district || first.subregion || first.city || 'Sekitarmu';
          const city = first.city || first.region || '';
          shortLabel = area;
          placeLabel = city && city !== area ? `${area} · ${city}` : area;
        }
      } catch {
        // Fallback label when offline reverse geocode is unavailable
      }
      setSelectedLocation({
        id: `gps-${Date.now()}`,
        name: placeLabel,
        shortName: shortLabel,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      showToast(`Lokasi terdeteksi: ${shortLabel}`);
    } catch {
      showToast('Gagal membaca GPS perangkat');
    } finally {
      setLocating(false);
    }
  };

  const handleSend = async () => {
    if (submitting || batchProgress) return;
    if (!hasSelectedPhoto) {
      showToast('Ambil atau pilih foto terlebih dahulu');
      return;
    }
    const parsed = createPapSchema.safeParse({
      spaceId: targetSpace.id,
      caption,
      special,
    });
    if (!parsed.success) {
      showToast(parsed.error.issues[0]?.message ?? 'Periksa data PAP');
      return;
    }
    setSubmitting(true);
    try {
      await submitPap({
        spaceId: targetSpace.id,
        sourceUri: pickedUri,
        sampleKey: sampleKey ?? undefined,
        caption: parsed.data.caption,
        location: selectedLocation,
        special: parsed.data.special,
        sticker,
        targetDateKey: effectiveDateKey,
        focalX: pickedUri ? faceMeta.focalX : 0.5,
        focalY: pickedUri ? faceMeta.focalY : 0.5,
        faceCount: pickedUri ? faceMeta.faceCount : 0,
        smileScore: pickedUri ? faceMeta.smileScore : 0,
        moodTag,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <GlassModalSheet
      visible={visible}
      onClose={closeComposer}
      title="Kirim Daily PAP"
      subtitle={
        effectiveDateKey
          ? `Mengisi kenangan untuk ${formatIndonesianDate(effectiveDateKey)}`
          : 'Foto disimpan utuh tanpa potong ke perangkat'
      }
    >
      {/* Anti-Salah Kirim Full-Color Space Banner */}
      <View style={[styles.antiWrongBanner, { backgroundColor: targetTheme.accent }]}>
        <View style={styles.antiWrongTop}>
          <Text style={[styles.antiWrongMeta, { fontFamily: fonts.semiBold }]}>
            Menyimpan ke Space ({targetSpace.type === 'couple' ? 'Mode Couple' : 'Mode Circle'})
          </Text>
          <Text style={[styles.antiWrongMeta, { fontFamily: fonts.bold }]}>
            Anti Salah Kirim
          </Text>
        </View>
        <Text style={[styles.antiWrongSpaceName, { fontFamily: fonts.extraBold }]}>
          {targetSpace.name}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.antiWrongPills}
        >
          {spaces.map((sp) => {
            const active = sp.id === targetSpace.id;
            return (
              <Pressable
                key={sp.id}
                onPress={() => setTargetSpaceId(sp.id)}
                style={[
                  styles.awPill,
                  active && styles.awPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.awPillText,
                    {
                      color: active ? '#1C1C1E' : '#FFFFFF',
                      fontFamily: fonts.semiBold,
                    },
                  ]}
                >
                  {sp.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Camera / Photo Preview */}
      <View
        style={[
          styles.previewBox,
          !hasSelectedPhoto && {
            backgroundColor: colors.inputBg,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: colors.glassBorder,
          },
        ]}
      >
        {hasSelectedPhoto ? (
          <>
            <Pressable
              onPress={() => setFullScreenPreview(true)}
              accessibilityRole="button"
              accessibilityLabel="Lihat pratinjau foto layar penuh"
              style={StyleSheet.absoluteFill}
            >
              <Image
                source={pickedUri ? { uri: pickedUri } : activeSample!.asset}
                style={StyleSheet.absoluteFill}
                contentFit={previewFull ? 'contain' : 'cover'}
                contentPosition={
                  pickedUri && !previewFull
                    ? getPhotoContentPosition(faceMeta.focalX, faceMeta.focalY)
                    : 'center'
                }
              />
            </Pressable>
            {analyzingFace || (pickedUri && faceMeta.faceCount > 0) ? (
              <View style={styles.faceStatusBadge}>
                <Sparkles size={11} color="#FFD166" />
                <Text style={[styles.faceStatusText, { fontFamily: fonts.semiBold }]}>
                  {analyzingFace
                    ? 'Mendeteksi wajah...'
                    : `Fokus otomatis · ${getFaceSmartLabel(faceMeta.faceCount, faceMeta.smileScore) ?? 'Wajah'}`}
                </Text>
              </View>
            ) : null}
            <Pressable
              onPress={() => setPreviewFull((v) => !v)}
              style={styles.fitToggleBtn}
            >
              <Text style={[styles.faceStatusText, { fontFamily: fonts.bold }]}>
                {previewFull ? 'Penuh' : 'Auto-Fokus'}
              </Text>
            </Pressable>
            <View style={styles.sizeBadge}>
              <Text style={[styles.sizeBadgeText, { fontFamily: fonts.semiBold }]}>
                {sizeText}
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.emptyPreview}>
            <Camera size={26} color={targetTheme.accent} />
            <Text style={[styles.emptyPreviewTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
              {batchProgress || 'Ambil atau pilih foto'}
            </Text>
            <Text style={[styles.emptyPreviewSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Disimpan penuh tanpa dipotong · Deteksi wajah otomatis
            </Text>
          </View>
        )}

        <View style={styles.pickerActions}>
          <Pressable onPress={handleOpenCamera} style={styles.pickerBtn}>
            <Camera size={13} color="#1C1C1E" />
            <Text style={[styles.pickerBtnText, { fontFamily: fonts.bold }]}>Kamera</Text>
          </Pressable>
          <Pressable onPress={handlePickGallery} style={styles.pickerBtn}>
            <ImagePlus size={13} color="#1C1C1E" />
            <Text style={[styles.pickerBtnText, { fontFamily: fonts.bold }]}>Galeri</Text>
          </Pressable>
          <Pressable onPress={() => void handleBatchImportGallery()} style={styles.pickerBtn}>
            <Layers size={13} color="#1C1C1E" />
            <Text style={[styles.pickerBtnText, { fontFamily: fonts.bold }]}>Impor</Text>
          </Pressable>
        </View>
      </View>

      {detectedDateKey && !composerDateKey ? (
        <View style={styles.smartHintRow}>
          <FilterChip
            label={`Pakai tanggal foto (${formatIndonesianDate(detectedDateKey)})`}
            active={effectiveDateKey === detectedDateKey}
            compact
            onPress={() =>
              setEffectiveDateKey((prev) => (prev === detectedDateKey ? null : detectedDateKey))
            }
          />
        </View>
      ) : null}

      {pickedUri && faceMeta.hasSmile && !special ? (
        <View style={styles.smartHintRow}>
          <FilterChip
            label="Senyum terdeteksi ✨ Tandai Momen Spesial"
            active={false}
            compact
            onPress={() => setSpecial(true)}
          />
        </View>
      ) : null}

      <Pressable
        onPress={() => setShowSampleStrip((v) => !v)}
        style={styles.sampleToggleRow}
      >
        <Text style={[styles.sampleToggleText, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
          {showSampleStrip ? 'Sembunyikan foto contoh' : 'Atau pilih foto contoh bawaan'}
        </Text>
      </Pressable>

      {showSampleStrip ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sampleStrip}
        >
          {SAMPLE_PHOTO_ASSETS.map((item) => {
            const active = !pickedUri && sampleKey === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  setPickedUri(null);
                  setSampleKey(item.key);
                  setDetectedDateKey(null);
                  setEffectiveDateKey(composerDateKey);
                  setFaceMeta({
                    faceCount: 0,
                    focalX: 0.5,
                    focalY: 0.5,
                    smileScore: 0,
                    hasSmile: false,
                  });
                }}
                style={[
                  styles.sampleThumb,
                  active && { borderColor: targetTheme.accent },
                ]}
              >
                <Image source={item.asset} style={StyleSheet.absoluteFill} contentFit="cover" />
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Caption */}
      <KalaTextInput
        previewLabel="Catatan PAP"
        value={caption}
        onChangeText={setCaption}
        maxLength={MAX_CAPTION_LENGTH}
        placeholder="Tulis catatan singkat (opsional)..."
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

      {/* Optional Mood Tag */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.locChipsRow}
      >
        {MOOD_TAGS.map((m) => (
          <FilterChip
            key={m.id}
            label={`${m.emoji} ${m.label}`}
            active={moodTag === m.id}
            compact
            onPress={() => setMoodTag((prev) => (prev === m.id ? null : m.id))}
          />
        ))}
      </ScrollView>

      {/* Geotag Picker */}
      <View style={styles.locationHeader}>
        <View style={styles.locationTitleRow}>
          <MapPin size={13} color={targetTheme.accent} />
          <Text style={[styles.locationTitle, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
            Geotag Peta Foto
          </Text>
        </View>
        <Pressable
          onPress={handleUseCurrentGps}
          disabled={locating}
          style={[styles.gpsBtn, { backgroundColor: targetTheme.tint }]}
        >
          {locating ? (
            <ActivityIndicator size="small" color={targetTheme.accent} />
          ) : (
            <Text style={[styles.gpsBtnText, { color: targetTheme.tintInk, fontFamily: fonts.bold }]}>
              Deteksi GPS
            </Text>
          )}
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.locChipsRow}
      >
        <FilterChip
          label="Tanpa lokasi (EXIF dihapus)"
          active={selectedLocation === null}
          compact
          onPress={() => setSelectedLocation(null)}
        />
        {JAKARTA_PLACES.map((pl) => (
          <FilterChip
            key={pl.id}
            label={pl.shortName}
            active={selectedLocation?.id === pl.id}
            compact
            onPress={() => setSelectedLocation(pl)}
          />
        ))}
        {selectedLocation && !JAKARTA_PLACES.some((p) => p.id === selectedLocation.id) ? (
          <FilterChip
            label={`📍 ${selectedLocation.shortName}`}
            active
            compact
            onPress={() => {}}
          />
        ) : null}
      </ScrollView>

      {/* Special Moment Toggle */}
      <GlassSurface variant="card" style={styles.specialCard}>
        <View style={styles.specialRow}>
          <View style={styles.specialTexts}>
            <Text style={[styles.specialTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
              Tandai Momen Spesial
            </Text>
            <Text style={[styles.specialSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Beri bingkai emas & stiker di kalender visual
            </Text>
          </View>
          <IosSwitch
            value={special}
            onValueChange={() => setSpecial((v) => !v)}
            accessibilityLabel="Tandai momen spesial"
          />
        </View>
        {special ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stickerRow}
          >
            {SPECIAL_STICKERS.map((st) => {
              const active = sticker === st;
              return (
                <Pressable
                  key={st}
                  onPress={() => setSticker(st)}
                  style={[
                    styles.stickerBtn,
                    {
                      backgroundColor: active ? targetTheme.tint : colors.pillMutedBg,
                      borderColor: active ? targetTheme.accent : 'transparent',
                    },
                  ]}
                >
                  <Text style={styles.stickerChar}>{st}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </GlassSurface>

      {/* Submit */}
      <Pressable
        onPress={handleSend}
        disabled={submitting || Boolean(batchProgress)}
        accessibilityRole="button"
        style={[
          styles.sendBtn,
          {
            backgroundColor: targetTheme.accent,
            opacity: submitting || batchProgress || !hasSelectedPhoto ? 0.65 : 1,
          },
        ]}
      >
        {submitting || batchProgress ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={[styles.sendBtnText, { fontFamily: fonts.bold }]}>
            Simpan PAP ke {targetSpace.name}
          </Text>
        )}
      </Pressable>
    </GlassModalSheet>

    <FullScreenImageModal
      visible={fullScreenPreview && hasSelectedPhoto}
      uri={pickedUri}
      assetSource={pickedUri ? null : activeSample?.asset ?? null}
      title={targetSpace.name}
      subtitle="Pratinjau foto utuh"
      caption={caption}
      onClose={() => setFullScreenPreview(false)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  antiWrongBanner: {
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 12,
  },
  antiWrongTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    opacity: 0.92,
    marginBottom: 3,
  },
  antiWrongMeta: {
    color: '#FFFFFF',
    fontSize: 11,
  },
  antiWrongSpaceName: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  antiWrongPills: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  awPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  awPillActive: {
    backgroundColor: '#FFFFFF',
  },
  awPillText: {
    fontSize: 11.5,
  },
  previewBox: {
    height: 215,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#141416',
    marginBottom: 10,
    position: 'relative',
  },
  sizeBadge: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 20, 24, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  sizeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
  },
  faceStatusBadge: {
    position: 'absolute',
    left: 10,
    top: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 20, 24, 0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  faceStatusText: {
    color: '#FFFFFF',
    fontSize: 10.5,
  },
  fitToggleBtn: {
    position: 'absolute',
    right: 10,
    top: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 20, 24, 0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  smartHintRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  pickerActions: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    gap: 6,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pickerBtnText: {
    color: '#1C1C1E',
    fontSize: 11,
  },
  sampleStrip: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 10,
  },
  sampleThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  input: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 10,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  locationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  locationTitle: {
    fontSize: 12,
  },
  gpsBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  gpsBtnText: {
    fontSize: 11,
  },
  locChipsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 10,
  },
  specialCard: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 14,
  },
  specialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  specialTexts: {
    flex: 1,
  },
  specialTitle: {
    fontSize: 13,
  },
  specialSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  stickerRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  stickerBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerChar: {
    fontSize: 16,
  },
  sendBtn: {
    borderRadius: 999,
    paddingVertical: 13.5,
    alignItems: 'center',
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  emptyPreview: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 34,
  },
  emptyPreviewTitle: {
    fontSize: 14,
    marginTop: 8,
  },
  emptyPreviewSub: {
    fontSize: 11.5,
    marginTop: 2,
    textAlign: 'center',
  },
  sampleToggleRow: {
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  sampleToggleText: {
    fontSize: 11.5,
  },
});
