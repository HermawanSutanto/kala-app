import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { resolvePhotoUri } from '@/services/fileStorage.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { getPhotoContentPosition } from '@/utils/face.utils';

export function OnThisDayModal() {
  const visible = useAppStore((s) => s.onThisDayOpen);
  const setVisible = useAppStore((s) => s.setOnThisDayOpen);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const memory = useAppStore((s) => s.onThisDayBySpace[s.activeSpaceId] ?? null);
  const openPhotoStack = useAppStore((s) => s.openPhotoStack);
  const photos = useAppStore((s) => s.photosBySpace[s.activeSpaceId] ?? []);
  const { spaceTheme, fonts } = useAppTheme();

  if (!memory || !activeSpace) return null;

  const targetPhoto = photos.find((p) => p.id === memory.photoId);

  return (
    <GlassModalSheet
      visible={visible}
      onClose={() => setVisible(false)}
      title="On This Day"
      subtitle={`${memory.dateLabel} · ${memory.yearsAgo} tahun lalu`}
      scrollable={false}
    >
      <View style={styles.previewBox}>
        <Image
          source={{ uri: resolvePhotoUri(memory.localPath) }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={getPhotoContentPosition(targetPhoto?.focalX, targetPhoto?.focalY)}
          cachePolicy="memory-disk"
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.82)']}
          style={styles.captionOverlay}
        >
          <Text style={[styles.captionText, { fontFamily: fonts.bold }]}>
            {memory.title}
          </Text>
        </LinearGradient>
      </View>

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
