import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useInputPreviewStore } from '@/store/useInputPreviewStore';
import { useAppTheme } from '@/theme/useAppTheme';

interface KeyboardInputPreviewBarProps {
  inModal?: boolean;
  keyboardHeightOverride?: number;
}

export function KeyboardInputPreviewBar({
  inModal = false,
  keyboardHeightOverride,
}: KeyboardInputPreviewBarProps) {
  const activeId = useInputPreviewStore((s) => s.activeId);
  const label = useInputPreviewStore((s) => s.label);
  const value = useInputPreviewStore((s) => s.value);
  const placeholder = useInputPreviewStore((s) => s.placeholder);
  const maxLength = useInputPreviewStore((s) => s.maxLength);
  const modalCount = useInputPreviewStore((s) => s.modalCount);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const [measuredKeyboardHeight, setMeasuredKeyboardHeight] = useState(0);

  useEffect(() => {
    if (keyboardHeightOverride !== undefined) return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setMeasuredKeyboardHeight(e.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setMeasuredKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [keyboardHeightOverride]);

  const effectiveHeight = keyboardHeightOverride ?? measuredKeyboardHeight;
  if (!activeId || effectiveHeight <= 0) return null;
  if (!inModal && modalCount > 0) return null;

  const bottomOffset = inModal || Platform.OS === 'ios' ? effectiveHeight + 8 : 8;
  const hasText = value.length > 0;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: bottomOffset }]}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.sheetBg,
            borderColor: spaceTheme.accent,
          },
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.labelRow}>
            <View style={[styles.dot, { backgroundColor: spaceTheme.accent }]} />
            <Text
              numberOfLines={1}
              style={[styles.label, { color: spaceTheme.accent, fontFamily: fonts.bold }]}
            >
              {label || 'Pratinjau Teks'}
            </Text>
          </View>

          <View style={styles.rightRow}>
            {typeof maxLength === 'number' && maxLength > 0 ? (
              <Text style={[styles.counter, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
                {value.length}/{maxLength}
              </Text>
            ) : null}
            <Pressable
              onPress={() => Keyboard.dismiss()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={[styles.donePill, { backgroundColor: spaceTheme.tint }]}
            >
              <Text style={[styles.doneText, { color: spaceTheme.tintInk, fontFamily: fonts.bold }]}>
                Selesai
              </Text>
            </Pressable>
          </View>
        </View>

        <Text
          numberOfLines={3}
          style={[
            styles.previewText,
            {
              color: hasText ? colors.ink : colors.tertiary,
              fontFamily: fonts.medium,
            },
          ]}
        >
          {hasText ? `${value}|` : placeholder || 'Ketik teks...'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 10,
    right: 10,
    zIndex: 999,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  label: {
    fontSize: 11,
    flexShrink: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  counter: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  donePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  doneText: {
    fontSize: 11,
  },
  previewText: {
    fontSize: 14,
    lineHeight: 19,
  },
});
