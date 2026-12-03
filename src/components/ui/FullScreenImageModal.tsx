import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RotateCcw, X } from 'lucide-react-native';

import { useAppTheme } from '@/theme/useAppTheme';

interface FullScreenImageModalProps {
  visible: boolean;
  uri?: string | null;
  assetSource?: number | null;
  title?: string;
  subtitle?: string;
  caption?: string;
  onClose: () => void;
}

export function FullScreenImageModal(props: FullScreenImageModalProps) {
  if (!props.visible || (!props.uri && !props.assetSource)) {
    return null;
  }

  return (
    <FullScreenImageViewer
      key={`${props.uri ?? 'asset'}-${props.assetSource ?? 0}`}
      {...props}
    />
  );
}

function FullScreenImageViewer({
  uri,
  assetSource,
  title,
  subtitle,
  caption,
  onClose,
}: FullScreenImageModalProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { fonts } = useAppTheme();
  const [showChrome, setShowChrome] = useState(true);
  const [isZoomed, setIsZoomed] = useState(false);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const toggleChrome = () => {
    setShowChrome((v) => !v);
  };

  const resetZoom = () => {
    scale.set(withTiming(1, { duration: 180 }));
    savedScale.set(1);
    translateX.set(withTiming(0, { duration: 180 }));
    translateY.set(withTiming(0, { duration: 180 }));
    savedX.set(0);
    savedY.set(0);
    setIsZoomed(false);
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const next = Math.max(1, Math.min(4, savedScale.value * e.scale));
      scale.set(next);
    })
    .onEnd(() => {
      if (scale.value < 1.05) {
        scale.set(withTiming(1, { duration: 180 }));
        savedScale.set(1);
        translateX.set(withTiming(0, { duration: 180 }));
        translateY.set(withTiming(0, { duration: 180 }));
        savedX.set(0);
        savedY.set(0);
        runOnJS(setIsZoomed)(false);
      } else {
        savedScale.set(scale.value);
        runOnJS(setIsZoomed)(true);
      }
    });

  const panGesture = Gesture.Pan()
    .minPointers(1)
    .maxPointers(2)
    .onUpdate((e) => {
      const curScale = Math.max(scale.value, savedScale.value);
      if (curScale <= 1.02) return;
      const maxX = ((curScale - 1) * windowWidth) / 2;
      const maxY = ((curScale - 1) * windowHeight) / 2;
      translateX.set(Math.max(-maxX, Math.min(maxX, savedX.value + e.translationX)));
      translateY.set(Math.max(-maxY, Math.min(maxY, savedY.value + e.translationY)));
    })
    .onEnd(() => {
      savedX.set(translateX.value);
      savedY.set(translateY.value);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.1) {
        scale.set(withTiming(1, { duration: 180 }));
        savedScale.set(1);
        translateX.set(withTiming(0, { duration: 180 }));
        translateY.set(withTiming(0, { duration: 180 }));
        savedX.set(0);
        savedY.set(0);
        runOnJS(setIsZoomed)(false);
      } else {
        scale.set(withTiming(2.4, { duration: 200 }));
        savedScale.set(2.4);
        runOnJS(setIsZoomed)(true);
      }
    });

  const singleTap = Gesture.Tap()
    .numberOfTaps(1)
    .onEnd(() => {
      runOnJS(toggleChrome)();
    });

  const taps = Gesture.Exclusive(doubleTap, singleTap);
  const composedGesture = Gesture.Simultaneous(pinchGesture, panGesture, taps);

  const imageAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const imageSource = uri ? { uri } : assetSource!;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <GestureDetector gesture={composedGesture}>
          <View style={styles.canvas}>
            <Animated.View style={[StyleSheet.absoluteFill, imageAnimStyle]}>
              <Image
                source={imageSource}
                style={StyleSheet.absoluteFill}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            </Animated.View>
          </View>
        </GestureDetector>

        {showChrome ? (
          <View
            pointerEvents="box-none"
            style={[styles.topBar, { paddingTop: Math.max(insets.top, 14) + 8 }]}
          >
            <View style={styles.topTextBlock}>
              {title ? (
                <Text
                  numberOfLines={1}
                  style={[styles.topTitle, { fontFamily: fonts.bold }]}
                >
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text
                  numberOfLines={1}
                  style={[styles.topSub, { fontFamily: fonts.medium }]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <View style={styles.topActions}>
              {isZoomed ? (
                <Pressable
                  onPress={resetZoom}
                  accessibilityRole="button"
                  accessibilityLabel="Reset zoom"
                  style={styles.pillBtn}
                >
                  <RotateCcw size={14} color="#FFFFFF" />
                  <Text style={[styles.pillBtnText, { fontFamily: fonts.bold }]}>
                    Reset
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Tutup layar penuh"
                style={styles.closeBtn}
              >
                <X size={20} color="#FFFFFF" strokeWidth={2.3} />
              </Pressable>
            </View>
          </View>
        ) : null}

        {showChrome && caption ? (
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.85)']}
            pointerEvents="none"
            style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}
          >
            <Text style={[styles.captionText, { fontFamily: fonts.semiBold }]}>
              {caption}
            </Text>
          </LinearGradient>
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  canvas: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.38)',
  },
  topTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  topTitle: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  topSub: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: 12,
    marginTop: 2,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  pillBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 32,
    paddingHorizontal: 18,
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
  },
});
