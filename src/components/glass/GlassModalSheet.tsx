import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
import { KeyboardInputPreviewBar } from '@/components/ui/KeyboardInputPreviewBar';
import { useInputPreviewStore } from '@/store/useInputPreviewStore';
import { useAppTheme } from '@/theme/useAppTheme';

interface GlassModalSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  scrollable?: boolean;
}

export function GlassModalSheet({
  visible,
  onClose,
  title,
  subtitle,
  headerRight,
  children,
  scrollable = true,
}: GlassModalSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { colors, fonts } = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) return;
    useInputPreviewStore.getState().incrementModalCount();
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      useInputPreviewStore.getState().decrementModalCount();
      setKeyboardHeight(0);
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const topSafe = Math.max(insets.top, 16) + 12;
  const bottomSafe = Math.max(insets.bottom, 12) + 8;
  const effectiveBottomOffset = keyboardHeight > 0 ? keyboardHeight + 82 : bottomSafe;
  const maxSheetHeight = Math.max(
    180,
    Math.round(windowHeight - topSafe - effectiveBottomOffset)
  );
  const defaultSheetHeight = Math.max(
    180,
    Math.round(maxSheetHeight * (keyboardHeight > 0 ? 1 : 0.84))
  );
  const activeMaxHeight = expanded ? maxSheetHeight : defaultSheetHeight;
  const maxScrollBodyHeight = Math.max(130, activeMaxHeight - 106);

  const sheetTranslateY = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      sheetTranslateY.set(0);
    }
  }, [visible, sheetTranslateY]);

  const handleClose = () => {
    setExpanded(false);
    onClose();
  };

  const dragGesture = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onUpdate((e) => {
      if (e.translationY >= 0) {
        sheetTranslateY.set(e.translationY);
      } else {
        sheetTranslateY.set(Math.max(-44, e.translationY * 0.35));
      }
    })
    .onEnd((e) => {
      if (e.translationY > 85 || e.velocityY > 650) {
        sheetTranslateY.set(
          withTiming(maxSheetHeight, { duration: 170 }, (finished) => {
            if (finished) {
              runOnJS(handleClose)();
            }
          })
        );
      } else if (e.translationY < -40 || e.velocityY < -500) {
        runOnJS(setExpanded)(true);
        sheetTranslateY.set(withSpring(0, { damping: 20, stiffness: 240 }));
      } else {
        sheetTranslateY.set(withSpring(0, { damping: 20, stiffness: 240 }));
      }
    });

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetTranslateY.value }],
  }));

  const backdropAnimStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      sheetTranslateY.value,
      [0, Math.max(220, maxSheetHeight * 0.65)],
      [1, 0],
      'clamp'
    );
    return { opacity: progress };
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <View style={styles.root}>
          <Animated.View style={[styles.backdropWrap, backdropAnimStyle]}>
            <Pressable
              style={[styles.backdrop, { backgroundColor: colors.overlayBackdrop }]}
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup panel"
            />
          </Animated.View>
          <Animated.View
            style={[
              styles.sheetContainer,
              {
                paddingBottom: effectiveBottomOffset,
                maxHeight: activeMaxHeight + effectiveBottomOffset,
              },
              sheetAnimStyle,
            ]}
            pointerEvents="box-none"
          >
            <GlassSurface variant="sheet" style={[styles.sheet, { maxHeight: activeMaxHeight }]}>
              <GestureDetector gesture={dragGesture}>
                <View>
                  <Pressable
                    onPress={() => setExpanded((v) => !v)}
                    hitSlop={{ top: 10, bottom: 10, left: 40, right: 40 }}
                    accessibilityRole="button"
                    accessibilityLabel={expanded ? 'Perkecil panel' : 'Perluas panel'}
                    style={styles.handleHitArea}
                  >
                    <View style={[styles.handle, { backgroundColor: colors.tertiary }]} />
                  </Pressable>
                  {title || headerRight ? (
                    <View style={styles.header}>
                      <View style={styles.titleBlock}>
                        {title ? (
                          <Text
                            numberOfLines={1}
                            style={[styles.title, { color: colors.ink, fontFamily: fonts.bold }]}
                          >
                            {title}
                          </Text>
                        ) : null}
                        {subtitle ? (
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.subtitle,
                              { color: colors.secondary, fontFamily: fonts.medium },
                            ]}
                          >
                            {subtitle}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.headerActions}>
                        {headerRight}
                        <Pressable
                          onPress={handleClose}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          accessibilityRole="button"
                          accessibilityLabel="Tutup"
                          style={[
                            styles.closeBtn,
                            {
                              backgroundColor: colors.glassSurface,
                              borderColor: colors.glassBorder,
                            },
                          ]}
                        >
                          <X size={16} color={colors.secondary} strokeWidth={2.2} />
                        </Pressable>
                      </View>
                    </View>
                  ) : null}
                </View>
              </GestureDetector>

              {scrollable ? (
                <ScrollView
                  style={{ maxHeight: maxScrollBodyHeight, flexGrow: 0 }}
                  showsVerticalScrollIndicator
                  nestedScrollEnabled
                  bounces={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={styles.scrollContent}
                >
                  {children}
                </ScrollView>
              ) : (
                <View style={styles.staticContent}>{children}</View>
              )}
            </GlassSurface>
          </Animated.View>
          <KeyboardInputPreviewBar inModal keyboardHeightOverride={keyboardHeight} />
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    paddingHorizontal: 10,
  },
  sheet: {
    paddingTop: 6,
    paddingHorizontal: 16,
    paddingBottom: 18,
    flexShrink: 1,
  },
  handleHitArea: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 999,
    opacity: 0.45,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 18,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 14,
  },
  staticContent: {
    paddingBottom: 4,
  },
});
