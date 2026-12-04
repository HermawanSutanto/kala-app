import React, { useEffect, useId } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

import { useInputPreviewStore } from '@/store/useInputPreviewStore';

export interface KalaTextInputProps extends TextInputProps {
  previewLabel?: string;
}

export function KalaTextInput({
  previewLabel,
  value,
  placeholder,
  maxLength,
  onFocus,
  onBlur,
  onChangeText,
  ...rest
}: KalaTextInputProps) {
  const inputId = useId();

  useEffect(() => {
    return () => {
      useInputPreviewStore.getState().clearFocusedInput(inputId);
    };
  }, [inputId]);

  useEffect(() => {
    if (typeof value === 'string') {
      useInputPreviewStore.getState().updateFocusedValue(inputId, value);
    }
  }, [inputId, value]);

  return (
    <TextInput
      {...rest}
      value={value}
      placeholder={placeholder}
      maxLength={maxLength}
      onFocus={(e) => {
        useInputPreviewStore.getState().setFocusedInput({
          id: inputId,
          label: previewLabel || placeholder || 'Pratinjau Input',
          value: typeof value === 'string' ? value : '',
          placeholder: placeholder ?? '',
          maxLength,
        });
        onFocus?.(e);
      }}
      onChangeText={(txt) => {
        useInputPreviewStore.getState().updateFocusedValue(inputId, txt);
        onChangeText?.(txt);
      }}
      onBlur={(e) => {
        useInputPreviewStore.getState().clearFocusedInput(inputId);
        onBlur?.(e);
      }}
    />
  );
}
