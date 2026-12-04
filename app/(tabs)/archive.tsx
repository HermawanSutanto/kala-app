import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart3, ChevronRight, LayoutGrid, MapPin, Play, Search, X } from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { FilterChip } from '@/components/ui/FilterChip';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { PhotoMapView } from '@/features/photo-map/PhotoMapView';
import { useScrollMinimizeTabBar } from '@/hooks/useScrollMinimizeTabBar';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { useAppTheme } from '@/theme/useAppTheme';
import { MOOD_TAGS, SAMPLE_PHOTO_ASSETS } from '@/utils/constants';
import { filterArchivePhotos } from '@/utils/archive.utils';
import { formatDayMonthShort, formatMonthYearShort } from '@/utils/date.utils';
import { getPhotoContentPosition } from '@/utils/face.utils';
import type { PapPhoto } from '@/types/domain.types';

export default function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const { handleScroll } = useScrollMinimizeTabBar();
  const { colors, spaceTheme, fonts } = useAppTheme();

  const spaces = useAppStore((s) => s.spaces);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const viewAllSpaces = useAppStore((s) => s.viewAllSpaces);
  const photosBySpace = useAppStore((s) => s.photosBySpace);
  const archiveView = useAppStore((s) => s.archiveView);
  const archiveMonthFilter = useAppStore((s) => s.archiveMonthFilter);
  const archiveSpecialOnly = useAppStore((s) => s.archiveSpecialOnly);
  const archiveSenderFilter = useAppStore((s) => s.archiveSenderFilter);
  const archiveSearchQuery = useAppStore((s) => s.archiveSearchQuery);
  const archiveFaceFilter = useAppStore((s) => s.archiveFaceFilter);
  const archiveMoodFilter = useAppStore((s) => s.archiveMoodFilter);

  const setArchiveView = useAppStore((s) => s.setArchiveView);
  const setArchiveMonthFilter = useAppStore((s) => s.setArchiveMonthFilter);
  const toggleArchiveSpecialOnly = useAppStore((s) => s.toggleArchiveSpecialOnly);
  const setArchiveSenderFilter = useAppStore((s) => s.setArchiveSenderFilter);
  const setArchiveSearchQuery = useAppStore((s) => s.setArchiveSearchQuery);
  const setArchiveFaceFilter = useAppStore((s) => s.setArchiveFaceFilter);
  const setArchiveMoodFilter = useAppStore((s) => s.setArchiveMoodFilter);
  const resetArchiveFilters = useAppStore((s) => s.resetArchiveFilters);
  const setRecapOpen = useAppStore((s) => s.setRecapOpen);
  const setStoryOpen = useAppStore((s) => s.setStoryOpen);
  const setInsightsOpen = useAppStore((s) => s.setInsightsOpen);
  const openPhotoStack = useAppStore((s) => s.openPhotoStack);
  const authUser = useAppStore((s) => s.authUser);
  const triggerCloudSync = useAppStore((s) => s.triggerCloudSync);
  const showToast = useAppStore((s) => s.showToast);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      if (authUser) {
        await triggerCloudSync();
      } else {
        showToast('Masuk dengan Google di tab Ruang untuk sinkronisasi cloud');
      }
    } finally {
      setRefreshing(false);
    }
  };

  const spaceColorById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const sp of spaces) {
      map[sp.id] = getSpaceThemePreset(sp.themeId).accent;
    }
    return map;
  }, [spaces]);

  const spaceNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const sp of spaces) {
      map[sp.id] = sp.name;
    }
    return map;
  }, [spaces]);

  const photos = useMemo(() => {
    if (!viewAllSpaces) return photosBySpace[activeSpace?.id ?? ''] ?? [];
    return spaces.flatMap((sp) => photosBySpace[sp.id] ?? []);
  }, [viewAllSpaces, spaces, photosBySpace, activeSpace?.id]);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>();
    for (const p of photos) {
      keys.add(p.dateKey.slice(0, 7));
    }
    return Array.from(keys)
      .sort((a, b) => b.localeCompare(a))
      .slice(0, 5)
      .map((ym) => {
        const y = Number(ym.slice(0, 4));
        const m = Number(ym.slice(5, 7));
        return { key: ym, label: formatMonthYearShort(y, m) };
      });
  }, [photos]);

  const senders = useMemo(() => {
    const set = new Set<string>();
    for (const p of photos) set.add(p.senderName);
    return ['all', ...Array.from(set)];
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    return filterArchivePhotos(photos, {
      spaceType: activeSpace?.type ?? 'couple',
      allowSenderFilter: viewAllSpaces,
      monthFilter: archiveMonthFilter,
      specialOnly: archiveSpecialOnly,
      senderFilter: archiveSenderFilter,
      searchQuery: archiveSearchQuery,
      faceFilter: archiveFaceFilter,
      moodFilter: archiveMoodFilter,
    });
  }, [
    photos,
    viewAllSpaces,
    archiveMonthFilter,
    archiveSpecialOnly,
    archiveSenderFilter,
    archiveSearchQuery,
    archiveFaceFilter,
    archiveMoodFilter,
    activeSpace?.type,
  ]);

  const photosWithLocation = useMemo(
    () => filteredPhotos.filter((p) => p.location !== null),
    [filteredPhotos]
  );

  if (!activeSpace) return null;

  const coverThumb = photos[0] ? resolvePhotoUri(photos[0].localPath, photos[0].remoteUrl) : null;

  const listHeader = (
    <View>
      <View style={styles.headerRow}>
        <View style={styles.headerTitleBlock}>
          <Text style={[styles.h2, { color: colors.ink, fontFamily: fonts.bold }]}>
            Arsip Foto
          </Text>
          <Text style={[styles.sub, { color: colors.secondary, fontFamily: fonts.medium }]}>
            {viewAllSpaces ? 'Semua Ruang' : activeSpace.name} · {photos.length} kenangan tersimpan
          </Text>
        </View>
        <View style={styles.headerActions}>
          {photos.length > 0 ? (
            <Pressable onPress={() => setStoryOpen(true)}>
              <GlassSurface variant="pill" style={styles.actionIconPill}>
                <Play size={13} color={spaceTheme.accent} fill={spaceTheme.accent} />
              </GlassSurface>
            </Pressable>
          ) : null}
          <Pressable onPress={() => setInsightsOpen(true)}>
            <GlassSurface variant="pill" style={styles.actionIconPill}>
              <BarChart3 size={14} color={spaceTheme.accent} />
            </GlassSurface>
          </Pressable>
          <Pressable onPress={() => setRecapOpen(true)}>
            <GlassSurface variant="pill" style={styles.recapPill}>
              <Text style={[styles.recapPillText, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
                Rekap
              </Text>
            </GlassSurface>
          </Pressable>
        </View>
      </View>

      <SegmentedControl
        value={archiveView}
        onChange={setArchiveView}
        options={[
          {
            key: 'grid',
            label: 'Galeri',
            icon: (c) => <LayoutGrid size={14} color={c} />,
          },
          {
            key: 'map',
            label: 'Peta Foto',
            icon: (c) => <MapPin size={14} color={c} />,
          },
        ]}
      />

      {archiveView === 'grid' ? (
        <Pressable onPress={() => setRecapOpen(true)} style={styles.recapBannerWrap}>
          <GlassSurface variant="card" style={styles.recapBanner}>
            <Image
              source={coverThumb ? { uri: coverThumb } : SAMPLE_PHOTO_ASSETS[0]!.asset}
              style={styles.recapThumb}
              contentFit="cover"
            />
            <View style={styles.recapBody}>
              <Text style={[styles.kicker, { color: spaceTheme.accent, fontFamily: fonts.bold }]}>
                Rekap Otomatis Bulanan
              </Text>
              <Text style={[styles.recapTitle, { color: colors.ink, fontFamily: fonts.semiBold }]}>
                Kolase bulanan siap dilihat
              </Text>
              <Text style={[styles.recapSub, { color: colors.secondary, fontFamily: fonts.medium }]}>
                Simpan poster kolase atau ekspor PDF
              </Text>
            </View>
            <ChevronRight size={16} color={colors.tertiary} />
          </GlassSurface>
        </Pressable>
      ) : null}

      <View style={[styles.searchBox, { backgroundColor: colors.inputBg, borderColor: colors.glassBorder }]}>
        <Search size={14} color={colors.tertiary} />
        <KalaTextInput
          previewLabel="Cari Arsip"
          value={archiveSearchQuery}
          onChangeText={setArchiveSearchQuery}
          placeholder="Cari caption, lokasi, atau komentar..."
          placeholderTextColor={colors.tertiary}
          style={[styles.searchInput, { color: colors.ink, fontFamily: fonts.medium }]}
        />
        {archiveSearchQuery.length > 0 ? (
          <Pressable
            onPress={() => setArchiveSearchQuery('')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <X size={14} color={colors.secondary} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <FilterChip
          label="Semua"
          active={archiveMonthFilter === 'all'}
          onPress={() => setArchiveMonthFilter('all')}
        />
        {monthOptions.map((m) => (
          <FilterChip
            key={m.key}
            label={m.label}
            active={archiveMonthFilter === m.key}
            onPress={() => setArchiveMonthFilter(m.key)}
          />
        ))}
        <FilterChip
          label="Momen Spesial"
          active={archiveSpecialOnly}
          onPress={toggleArchiveSpecialOnly}
        />
        <FilterChip
          label="Ada Wajah"
          active={archiveFaceFilter === 'with_faces'}
          onPress={() =>
            setArchiveFaceFilter(archiveFaceFilter === 'with_faces' ? 'all' : 'with_faces')
          }
        />
        <FilterChip
          label="Berdua / Grup"
          active={archiveFaceFilter === 'couple_group'}
          onPress={() =>
            setArchiveFaceFilter(archiveFaceFilter === 'couple_group' ? 'all' : 'couple_group')
          }
        />
        <FilterChip
          label="Senyum"
          active={archiveFaceFilter === 'smiles'}
          onPress={() =>
            setArchiveFaceFilter(archiveFaceFilter === 'smiles' ? 'all' : 'smiles')
          }
        />
        {MOOD_TAGS.map((m) => (
          <FilterChip
            key={m.id}
            label={`${m.emoji} ${m.label}`}
            active={archiveMoodFilter === m.id}
            onPress={() => setArchiveMoodFilter(archiveMoodFilter === m.id ? 'all' : m.id)}
          />
        ))}
      </ScrollView>

      {(activeSpace.type === 'circle' || viewAllSpaces) && senders.length > 2 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {senders.map((s) => (
            <FilterChip
              key={s}
              label={s === 'all' ? 'Semua Anggota' : s}
              active={archiveSenderFilter === s}
              onPress={() => setArchiveSenderFilter(s)}
            />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );

  if (archiveView === 'map') {
    return (
      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.mapContainer,
          { paddingTop: insets.top + 8, paddingBottom: 112 + insets.bottom },
        ]}
      >
        {listHeader}
        <PhotoMapView
          photosWithLocation={photosWithLocation}
          allPhotos={photos}
          viewAllSpaces={viewAllSpaces}
          spaceColorById={spaceColorById}
          spaceNameById={spaceNameById}
        />
      </ScrollView>
    );
  }

  return (
    <View style={styles.flex}>
      <FlashList
        data={filteredPhotos}
        keyExtractor={(item: PapPhoto) => item.id}
        numColumns={3}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={spaceTheme.accent}
            colors={[spaceTheme.accent]}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 15,
          paddingBottom: 112 + insets.bottom,
        }}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <GlassSurface variant="card" style={styles.emptyCard}>
            <Text style={[styles.emptyTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
              Tidak ada foto yang cocok
            </Text>
            <Text style={[styles.emptySub, { color: colors.secondary, fontFamily: fonts.medium }]}>
              Ubah filter bulan atau momen spesial untuk melihat arsip lainnya.
            </Text>
            <Pressable
              onPress={resetArchiveFilters}
              style={[styles.resetBtn, { backgroundColor: spaceTheme.accent }]}
            >
              <Text style={[styles.resetBtnText, { fontFamily: fonts.bold }]}>
                Reset Filter
              </Text>
            </Pressable>
          </GlassSurface>
        }
        renderItem={({ item }: { item: PapPhoto }) => {
          const sameDayPhotos = photos.filter((p) => p.dateKey === item.dateKey);
          const idxInDay = Math.max(
            0,
            sameDayPhotos.findIndex((p) => p.id === item.id)
          );
          const spaceAccent = spaceColorById[item.spaceId];
          return (
            <Pressable
              onPress={() => openPhotoStack(item.dateKey, idxInDay)}
              style={({ pressed }) => [
                styles.tileWrap,
                { transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <View
                style={[
                  styles.tile,
                  viewAllSpaces && spaceAccent
                    ? { borderWidth: 2.5, borderColor: spaceAccent }
                    : null,
                ]}
              >
                {resolvePhotoUri(item.localPath) ? (
                  <Image
                    key={`${item.id}-v${item.localMediaVersion ?? 0}`}
                    source={{ uri: resolvePhotoUri(item.localPath) }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    contentPosition={getPhotoContentPosition(item.focalX, item.focalY)}
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View style={styles.tileLoading}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                )}
                {viewAllSpaces && spaceAccent ? (
                  <View style={[styles.spaceCornerDot, { backgroundColor: spaceAccent }]} />
                ) : (item.faceCount ?? 0) > 0 && !item.special ? (
                  <View style={styles.faceMiniBadge}>
                    <Text style={styles.faceMiniText}>
                      {item.smileScore >= 0.65 ? '😊' : item.faceCount >= 2 ? '👥' : '🙂'}
                    </Text>
                  </View>
                ) : null}
                {item.special ? (
                  <View
                    style={[
                      styles.pinBadge,
                      { backgroundColor: colors.specialBadgeBg },
                    ]}
                  >
                    <Text style={styles.pinChar}>{item.sticker || '✨'}</Text>
                  </View>
                ) : null}
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.75)']}
                  style={styles.tileMeta}
                >
                  <Text style={[styles.tileMetaText, { fontFamily: fonts.semiBold }]}>
                    {formatDayMonthShort(item.dateKey)}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.tileMetaText, { fontFamily: fonts.semiBold }]}
                  >
                    {item.senderName}
                  </Text>
                </LinearGradient>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  mapContainer: {
    paddingHorizontal: 15,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingTop: 4,
  },
  headerTitleBlock: {
    flex: 1,
  },
  h2: {
    fontSize: 21,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  recapPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionIconPill: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recapPillText: {
    fontSize: 12.5,
  },
  recapBannerWrap: {
    marginBottom: 12,
  },
  recapBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 11,
  },
  recapThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  recapBody: {
    flex: 1,
  },
  kicker: {
    fontSize: 11,
    marginBottom: 2,
  },
  recapTitle: {
    fontSize: 13,
  },
  recapSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  faceMiniBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 20, 24, 0.56)',
  },
  spaceCornerDot: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 10,
    height: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  faceMiniText: {
    fontSize: 10,
  },
  tileWrap: {
    flex: 1,
    padding: 3,
  },
  tile: {
    aspectRatio: 3 / 4,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#1C1C1E',
    justifyContent: 'flex-end',
  },
  tileLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinChar: {
    fontSize: 10,
  },
  tileMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingHorizontal: 6,
    paddingBottom: 6,
    gap: 4,
  },
  tileMetaText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 14.5,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 14,
  },
  resetBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  resetBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
  },
});
