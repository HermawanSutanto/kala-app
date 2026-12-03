import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { X } from 'lucide-react-native';

import { GlassSurface } from '@/components/glass/GlassSurface';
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
  const { colors, fonts } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView
          style={styles.root}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable
            style={[styles.backdrop, { backgroundColor: colors.overlayBackdrop }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Tutup panel"
          />
          <View
            style={[
              styles.sheetContainer,
              { paddingBottom: Math.max(insets.bottom, 12) + 6 },
            ]}
            pointerEvents="box-none"
          >
            <GlassSurface variant="sheet" style={styles.sheet}>
              <View style={[styles.handle, { backgroundColor: colors.tertiary }]} />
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
                      onPress={onClose}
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

              {scrollable ? (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={styles.scrollContent}
                >
                  {children}
                </ScrollView>
              ) : (
                <View style={styles.staticContent}>{children}</View>
              )}
            </GlassSurface>
          </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheetContainer: {
    paddingHorizontal: 10,
    maxHeight: '92%',
  },
  sheet: {
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 999,
    opacity: 0.45,
    alignSelf: 'center',
    marginBottom: 12,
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
    paddingBottom: 6,
  },
  staticContent: {
    paddingBottom: 4,
  },
});
