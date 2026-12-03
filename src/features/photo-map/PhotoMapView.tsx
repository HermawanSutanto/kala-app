import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import WebView, { type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { ChevronLeft, ChevronRight, MapPin, WifiOff } from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import {
  getPhotoThumbnailDataUri,
  resolvePhotoUri,
} from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatDayMonthShort } from '@/utils/date.utils';
import type { PapPhoto } from '@/types/domain.types';

const EMPTY_PHOTOS: PapPhoto[] = [];

interface PhotoMapViewProps {
  photosWithLocation: PapPhoto[];
  allPhotos?: PapPhoto[];
  viewAllSpaces?: boolean;
  spaceColorById?: Record<string, string>;
  spaceNameById?: Record<string, string>;
}

interface PinPayload {
  locId: string;
  lat: number;
  lng: number;
  shortName: string;
  count: number;
  special: boolean;
  borderColor?: string | null;
  thumbUri: string;
  photoIds: string[];
}

interface WebViewHandle {
  injectJavaScript: (script: string) => void;
}

const ForwardedWebView = WebView as unknown as React.ForwardRefExoticComponent<
  WebViewProps & React.RefAttributes<WebViewHandle>
>;

export function PhotoMapView({
  photosWithLocation,
  allPhotos,
  viewAllSpaces = false,
  spaceColorById = {},
  spaceNameById = {},
}: PhotoMapViewProps) {
  const activeSpacePhotos = useAppStore((s) => s.photosBySpace[s.activeSpaceId] ?? EMPTY_PHOTOS);
  const allSpacePhotos = allPhotos ?? activeSpacePhotos;
  const selectedMapPhotoId = useAppStore((s) => s.selectedMapPhotoId);
  const setSelectedMapPhotoId = useAppStore((s) => s.setSelectedMapPhotoId);
  const openPhotoStack = useAppStore((s) => s.openPhotoStack);
  const { colors, spaceTheme, darkMode, fonts } = useAppTheme();

  const webViewRef = useRef<WebViewHandle>(null);
  const [thumbMap, setThumbMap] = useState<Record<string, string>>({});
  const [mapOffline, setMapOffline] = useState(false);

  useEffect(() => {
    if (photosWithLocation.length === 0) return;
    const exists = photosWithLocation.some((p) => p.id === selectedMapPhotoId);
    if (!exists) {
      setSelectedMapPhotoId(photosWithLocation[0]!.id);
    }
  }, [photosWithLocation, selectedMapPhotoId, setSelectedMapPhotoId]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const next: Record<string, string> = {};
      for (const photo of photosWithLocation) {
        if (thumbMap[photo.id]) {
          next[photo.id] = thumbMap[photo.id]!;
        } else {
          const dataUri = await getPhotoThumbnailDataUri(photo.localPath);
          if (dataUri) next[photo.id] = dataUri;
        }
      }
      if (active) setThumbMap(next);
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photosWithLocation]);

  const selectedPhoto = useMemo(
    () =>
      photosWithLocation.find((p) => p.id === selectedMapPhotoId) ??
      photosWithLocation[0] ??
      null,
    [photosWithLocation, selectedMapPhotoId]
  );

  const sameLocPhotos = useMemo(() => {
    if (!selectedPhoto?.location) return [];
    return photosWithLocation.filter(
      (p) => p.location?.id === selectedPhoto.location?.id
    );
  }, [photosWithLocation, selectedPhoto]);

  const posInLoc = Math.max(
    0,
    sameLocPhotos.findIndex((p) => p.id === selectedPhoto?.id)
  );

  const pinsPayload: PinPayload[] = useMemo(() => {
    const grouped = new Map<string, PapPhoto[]>();
    for (const p of photosWithLocation) {
      if (!p.location) continue;
      const arr = grouped.get(p.location.id) ?? [];
      arr.push(p);
      grouped.set(p.location.id, arr);
    }
    const list: PinPayload[] = [];
    grouped.forEach((items, locId) => {
      const cover = items[0]!;
      const loc = cover.location!;
      list.push({
        locId,
        lat: loc.latitude,
        lng: loc.longitude,
        shortName: loc.shortName,
        count: items.length,
        special: items.some((i) => i.special),
        borderColor: viewAllSpaces ? (spaceColorById[cover.spaceId] ?? null) : null,
        thumbUri: thumbMap[cover.id] ?? '',
        photoIds: items.map((i) => i.id),
      });
    });
    return list;
  }, [photosWithLocation, thumbMap, viewAllSpaces, spaceColorById]);

  // Note: mapHtml intentionally excludes selectedPhoto?.id so WebView never reloads on pin selection.
  const mapHtml = useMemo(() => {
    const pinsJson = JSON.stringify(pinsPayload).replace(/</g, '\\u003c');
    const thumbMapJson = JSON.stringify(thumbMap).replace(/</g, '\\u003c');
    const initialSelectedId = JSON.stringify(selectedMapPhotoId ?? photosWithLocation[0]?.id ?? null);
    const tileUrl = darkMode
      ? 'https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
      : 'https://services.arcgisonline.com/arcgis/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin:0; padding:0; width:100%; height:100%; background:${darkMode ? '#1C1C1E' : '#E4E7EB'}; }
    .pin-wrap { position:relative; width:46px; height:54px; display:flex; flex-direction:column; align-items:center; transition: transform 0.2s ease; }
    .pin-wrap.sel { transform: scale(1.14) translateY(-3px); }
    .pin-frame { width:44px; height:44px; border-radius:14px; overflow:hidden; border:2.5px solid #fff; box-shadow:0 5px 14px rgba(0,0,0,0.28); background:#222; }
    .pin-frame.spec { border-color:#FF9F1C; box-shadow:0 0 0 2px #fff, 0 6px 16px rgba(255,159,28,0.45); }
    .pin-frame img { width:100%; height:100%; object-fit:cover; display:block; }
    .pin-tail { width:10px; height:10px; background:#fff; transform:rotate(45deg); margin-top:-6px; border-radius:2px; }
    .pin-tail.spec { background:#FF9F1C; }
    .pin-cnt { position:absolute; top:-5px; right:-5px; min-width:18px; height:18px; padding:0 4px; border-radius:999px; background:${spaceTheme.accent}; color:#fff; border:1.5px solid #fff; font:800 9.5px/18px sans-serif; text-align:center; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    if (typeof L === 'undefined') {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'offline' }));
    } else {
      const pins = ${pinsJson};
      const thumbs = ${thumbMapJson};
      let activePhotoId = ${initialSelectedId};
      const center = pins.length ? [pins[0].lat, pins[0].lng] : [-6.2088, 106.805];
      const map = L.map('map', { zoomControl: false, attributionControl: false }).setView(center, 12);
      L.tileLayer('${tileUrl}', { maxZoom: 18 }).addTo(map);
      const markersByLoc = new Map();

      function buildPinIcon(pin, selId) {
        const isSel = selId && pin.photoIds.indexOf(selId) >= 0;
        const coverId = isSel ? selId : pin.photoIds[0];
        const uri = thumbs[coverId] || pin.thumbUri || '';
        const imgHtml = uri ? '<img src="' + uri + '" />' : '';
        const cntHtml = pin.count > 1 ? '<span class="pin-cnt">' + pin.count + '</span>' : '';
        const customBorder = pin.borderColor ? 'style="border-color:' + pin.borderColor + '"' : '';
        return L.divIcon({
          className: '',
          iconSize: [46, 54],
          iconAnchor: [23, 52],
          html: '<div class="pin-wrap ' + (isSel ? 'sel' : '') + '"><div class="pin-frame ' + (pin.special && !pin.borderColor ? 'spec' : '') + '" ' + customBorder + '>' + imgHtml + '</div>' + cntHtml + '<div class="pin-tail ' + (pin.special && !pin.borderColor ? 'spec' : '') + '"></div></div>'
        });
      }

      window.__kalaSelectPhoto = function(photoId, shouldPan) {
        activePhotoId = photoId;
        pins.forEach(pin => {
          const marker = markersByLoc.get(pin.locId);
          if (marker) {
            marker.setIcon(buildPinIcon(pin, activePhotoId));
          }
          if (shouldPan && photoId && pin.photoIds.indexOf(photoId) >= 0) {
            map.panTo([pin.lat, pin.lng], { animate: true, duration: 0.35 });
          }
        });
      };

      const bounds = [];
      pins.forEach(pin => {
        bounds.push([pin.lat, pin.lng]);
        const marker = L.marker([pin.lat, pin.lng], { icon: buildPinIcon(pin, activePhotoId) }).addTo(map);
        markersByLoc.set(pin.locId, marker);
        marker.on('click', () => {
          window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'selectPin', photoIds: pin.photoIds }));
        });
      });
      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [46, 46], maxZoom: 13 });
      }
    }
  </script>
</body>
</html>`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinsPayload, thumbMap, darkMode, spaceTheme.accent]);

  // Smoothly pan & highlight pin in-place without reloading WebView
  useEffect(() => {
    if (!selectedPhoto?.id || mapOffline) return;
    const script = `window.__kalaSelectPhoto && window.__kalaSelectPhoto(${JSON.stringify(selectedPhoto.id)}, true); true;`;
    webViewRef.current?.injectJavaScript(script);
  }, [selectedPhoto?.id, mapOffline]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as { type: string; photoIds?: string[] };
      if (msg.type === 'offline') {
        setMapOffline(true);
        return;
      }
      if (msg.type === 'selectPin' && msg.photoIds && msg.photoIds.length > 0) {
        const curIdx = msg.photoIds.indexOf(selectedPhoto?.id ?? '');
        const nextId =
          curIdx >= 0 && msg.photoIds.length > 1
            ? msg.photoIds[(curIdx + 1) % msg.photoIds.length]!
            : msg.photoIds[0]!;
        setSelectedMapPhotoId(nextId);
      }
    } catch {
      // Ignore malformed messages
    }
  };

  return (
    <View
      style={[
        styles.mapShell,
        {
          borderColor: colors.glassBorder,
          backgroundColor: darkMode ? '#1C1C1E' : '#E4E7EB',
        },
      ]}
    >
      {mapOffline ? (
        <View style={[styles.offlineBox, { backgroundColor: colors.bg }]}>
          <View style={styles.offlineHeader}>
            <WifiOff size={15} color={spaceTheme.accent} />
            <Text style={[styles.offlineTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
              Mode Peta Offline (Daftar Lokasi Lokal)
            </Text>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.offlineList}>
            {pinsPayload.map((pin) => {
              const isSelected = selectedPhoto ? pin.photoIds.includes(selectedPhoto.id) : false;
              return (
                <Pressable
                  key={pin.locId}
                  onPress={() => setSelectedMapPhotoId(pin.photoIds[0] ?? null)}
                >
                  <GlassSurface
                    variant="card"
                    style={[
                      styles.offlineItem,
                      isSelected && { borderColor: spaceTheme.accent, borderWidth: 1.5 },
                    ]}
                  >
                    {pin.thumbUri ? (
                      <Image
                        source={{ uri: pin.thumbUri }}
                        style={styles.offlineThumb}
                        contentFit="cover"
                      />
                    ) : null}
                    <View style={styles.floatBody}>
                      <Text style={[styles.offlineName, { color: colors.ink, fontFamily: fonts.bold }]}>
                        {pin.shortName}
                      </Text>
                      <Text style={[styles.floatMeta, { color: colors.secondary, fontFamily: fonts.medium }]}>
                        {pin.count} foto tersimpan
                      </Text>
                    </View>
                  </GlassSurface>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <ForwardedWebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: mapHtml }}
          onMessage={handleMessage}
          onError={() => setMapOffline(true)}
          style={styles.webview}
          scrollEnabled={false}
        />
      )}

      <GlassSurface variant="card" style={styles.floatCard} tintColor={colors.glassSurfaceStrong}>
        {selectedPhoto && selectedPhoto.location ? (
          <View style={styles.floatRow}>
            <Image
              key={`${selectedPhoto.id}-v${selectedPhoto.localMediaVersion ?? 0}`}
              source={{ uri: resolvePhotoUri(selectedPhoto.localPath) }}
              style={[
                styles.floatThumb,
                viewAllSpaces && spaceColorById[selectedPhoto.spaceId]
                  ? { borderWidth: 2, borderColor: spaceColorById[selectedPhoto.spaceId] }
                  : null,
              ]}
              contentFit="cover"
            />
            <View style={styles.floatBody}>
              <View style={styles.floatLocRow}>
                <MapPin size={11} color={spaceTheme.accent} />
                <Text
                  numberOfLines={1}
                  style={[styles.floatLocText, { color: spaceTheme.accent, fontFamily: fonts.bold }]}
                >
                  {selectedPhoto.location.name}
                  {viewAllSpaces && spaceNameById[selectedPhoto.spaceId]
                    ? ` · ${spaceNameById[selectedPhoto.spaceId]}`
                    : ''}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={[styles.floatCaption, { color: colors.ink, fontFamily: fonts.bold }]}
              >
                {selectedPhoto.caption}
              </Text>
              <Text style={[styles.floatMeta, { color: colors.secondary, fontFamily: fonts.medium }]}>
                {selectedPhoto.senderName} · {formatDayMonthShort(selectedPhoto.dateKey)}
              </Text>
              {sameLocPhotos.length > 1 ? (
                <View style={styles.multiNavRow}>
                  <Pressable
                    onPress={() => {
                      const prev =
                        sameLocPhotos[(posInLoc - 1 + sameLocPhotos.length) % sameLocPhotos.length]!;
                      setSelectedMapPhotoId(prev.id);
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityLabel="Foto sebelumnya di lokasi ini"
                    style={[styles.miniBtn, { backgroundColor: colors.pillMutedBg }]}
                  >
                    <ChevronLeft size={13} color={colors.ink} />
                  </Pressable>
                  <Text style={[styles.multiCounter, { color: colors.secondary, fontFamily: fonts.bold }]}>
                    {posInLoc + 1}/{sameLocPhotos.length}
                  </Text>
                  <Pressable
                    onPress={() => {
                      const next = sameLocPhotos[(posInLoc + 1) % sameLocPhotos.length]!;
                      setSelectedMapPhotoId(next.id);
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityLabel="Foto berikutnya di lokasi ini"
                    style={[styles.miniBtn, { backgroundColor: colors.pillMutedBg }]}
                  >
                    <ChevronRight size={13} color={colors.ink} />
                  </Pressable>
                </View>
              ) : null}
            </View>
            <Pressable
              onPress={() => {
                const dayList = allSpacePhotos
                  .filter((p) => p.dateKey === selectedPhoto.dateKey)
                  .sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
                const dayIndex = dayList.findIndex((p) => p.id === selectedPhoto.id);
                openPhotoStack(selectedPhoto.dateKey, Math.max(0, dayIndex));
              }}
              style={[styles.openBtn, { backgroundColor: spaceTheme.accent }]}
            >
              <Text style={[styles.openBtnText, { fontFamily: fonts.bold }]}>Buka</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={[styles.emptyMapText, { color: colors.secondary, fontFamily: fonts.medium }]}>
            Belum ada foto berlokasi untuk filter ini.
          </Text>
        )}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  mapShell: {
    height: 440,
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  offlineBox: {
    flex: 1,
    padding: 14,
    paddingBottom: 110,
  },
  offlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 10,
  },
  offlineTitle: {
    fontSize: 13,
  },
  offlineList: {
    gap: 8,
  },
  offlineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
  },
  offlineThumb: {
    width: 40,
    height: 40,
    borderRadius: 11,
  },
  offlineName: {
    fontSize: 13,
  },
  floatCard: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    borderRadius: 20,
    padding: 10,
  },
  floatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  floatThumb: {
    width: 48,
    height: 48,
    borderRadius: 13,
  },
  floatBody: {
    flex: 1,
  },
  floatLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  floatLocText: {
    fontSize: 11,
    flex: 1,
  },
  floatCaption: {
    fontSize: 12.5,
    marginTop: 1,
  },
  floatMeta: {
    fontSize: 11,
    marginTop: 1,
  },
  multiNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  miniBtn: {
    width: 24,
    height: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  multiCounter: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  openBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  openBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
  },
  emptyMapText: {
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 8,
  },
});
