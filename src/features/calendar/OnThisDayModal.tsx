import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Maximize2 } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { FullScreenImageModal } from '@/components/ui/FullScreenImageModal';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { getPhotoContentPosition } from '@/utils/face.utils';
import type { PapPhoto } from '@/types/domain.types';

const EMPTY_PHOTOS: PapPhoto[] = [];

export function OnThisDayModal() {
  const visible = useAppStore((s) => s.onThisDayOpen);
  const setVisible = useAppStore((s) => s.setOnThisDayOpen);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const memory = useAppStore((s) => s.onThisDayBySpace[s.activeSpaceId] ?? null);
  const openPhotoStack = useAppStore((s) => s.openPhotoStack);
  const photos = useAppStore((s) => s.photosBySpace[s.activeSpaceId] ?? EMPTY_PHOTOS);
  const { spaceTheme, fonts } = useAppTheme();
  const [fullScreenOpen, setFullScreenOpen] = useState(false);

  if (!memory || !activeSpace) return null;

  const targetPhoto = photos.find((p) => p.id === memory.photoId);
  const photoUri = resolvePhotoUri(memory.localPath);

  return (
    <>
      <GlassModalSheet
        visible={visible}
        onClose={() => setVisible(false)}
        title="On This Day"
        subtitle={`${memory.dateLabel} · ${memory.yearsAgo} tahun lalu`}
      >
        <Pressable
          onPress={() => setFullScreenOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Lihat foto layar penuh"
          style={styles.previewBox}
        >
          <Image
            source={{ uri: photoUri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition={getPhotoContentPosition(targetPhoto?.focalX, targetPhoto?.focalY)}
            cachePolicy="memory-disk"
          />
          <View style={styles.expandBadge}>
            <Maximize2 size={13} color="#FFFFFF" />
          </View>
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.82)']}
            style={styles.captionOverlay}
          >
            <Text style={[styles.captionText, { fontFamily: fonts.bold }]}>
              {memory.title}
            </Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => {
            setVisible(false);
            if (targetPhoto) {
              openPhotoStack(targetPhoto.dateKey, 0);
            }
          }}
          accessibilityRole="button"
          style={[styles.primaryBtn, { backgroundColor: spaceTheme.accent }]}
        >
          <Text style={[styles.primaryBtnText, { fontFamily: fonts.bold }]}>
            Lihat Detail Kenangan di {activeSpace.name}
          </Text>
        </Pressable>
      </GlassModalSheet>

      <FullScreenImageModal
        visible={fullScreenOpen}
        uri={photoUri}
        title="On This Day"
        subtitle={`${memory.dateLabel} · ${memory.yearsAgo} tahun lalu`}
        caption={memory.title}
        onClose={() => setFullScreenOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  previewBox: {
    height: 300,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#141416',
    marginBottom: 14,
    justifyContent: 'flex-end',
  },
  expandBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 20, 24, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  captionOverlay: {
    paddingTop: 32,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 14.5,
  },
  primaryBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
});
