import React, { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import { useAppTheme } from '@/theme/useAppTheme';
import { triggerHaptic } from '@/utils/haptics.utils';

interface EditTextModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  label: string;
  placeholder: string;
  initialValue: string;
  maxLength: number;
  onSubmit: (value: string) => void;
}

export function EditTextModal(props: EditTextModalProps) {
  if (!props.visible) return null;
  return <EditTextModalContent key={`${props.title}-${props.initialValue}`} {...props} />;
}

function EditTextModalContent({
  onClose,
  title,
  subtitle,
  label,
  placeholder,
  initialValue,
  maxLength,
  onSubmit,
}: EditTextModalProps) {
  const { colors, spaceTheme, fonts } = useAppTheme();
  const [value, setValue] = useState(initialValue);
  const visible = true;

  const handleSave = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    triggerHaptic('success');
    onSubmit(trimmed);
    onClose();
  };

  return (
    <GlassModalSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      scrollable={false}
    >
      <Text style={[styles.label, { color: colors.secondary, fontFamily: fonts.semiBold }]}>
        {label}
      </Text>
      <KalaTextInput
        previewLabel={label}
        value={value}
        onChangeText={setValue}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={colors.tertiary}
        autoFocus
        onSubmitEditing={handleSave}
        returnKeyType="done"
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
      <Pressable
        onPress={handleSave}
        accessibilityRole="button"
        style={[styles.saveBtn, { backgroundColor: spaceTheme.accent }]}
      >
        <Text style={[styles.saveBtnText, { fontFamily: fonts.bold }]}>Simpan</Text>
      </Pressable>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    marginBottom: 6,
  },
  input: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 14,
  },
  saveBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
});
