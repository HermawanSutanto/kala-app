import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';

export function GlassToast() {
  const toastMessage = useAppStore((s) => s.toastMessage);
  const toastNonce = useAppStore((s) => s.toastNonce);
  const [dismissedNonce, setDismissedNonce] = useState(0);
  const insets = useSafeAreaInsets();
  const { colors, fonts } = useAppTheme();

  useEffect(() => {
    if (!toastMessage || toastNonce === 0) return;
    const timer = setTimeout(() => {
      setDismissedNonce(toastNonce);
    }, 2400);
    return () => clearTimeout(timer);
  }, [toastMessage, toastNonce]);

  const visible = Boolean(toastMessage) && toastNonce > 0 && dismissedNonce !== toastNonce;
  if (!visible || !toastMessage) return null;

  return (
    <Animated.View
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(200)}
      pointerEvents="none"
      style={[styles.wrapper, { top: Math.max(insets.top, 12) + 8 }]}
    >
      <GlassSurface variant="pill" style={styles.pill} tintColor={colors.glassSurfaceStrong}>
        <Text
          numberOfLines={1}
          style={[styles.text, { color: colors.ink, fontFamily: fonts.semiBold }]}
        >
          {toastMessage}
        </Text>
      </GlassSurface>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 200,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: '94%',
  },
  text: {
    fontSize: 12.5,
  },
});
