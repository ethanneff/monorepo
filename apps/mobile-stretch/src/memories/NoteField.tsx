import { useTheme } from '@shared/components';
import { useEffect, useRef } from 'react';
// The shared input has only one line.
// eslint-disable-next-line no-restricted-imports
import { TextInput, type TextInputInstance } from 'react-native';
import { fonts } from '@/theme';
import { useTextSize } from '@/ui/useTextSize';

type Properties = {
  readonly defaultValue: string;
  readonly onChangeText: (text: string) => void;
};

const MOST = 2.2;

export const NoteField = ({ defaultValue, onChangeText }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { fit } = useTextSize();
  const inputRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <TextInput
      accessibilityLabel="Your note"
      cursorColor={colors.primary}
      defaultValue={defaultValue}
      multiline
      onChangeText={onChangeText}
      placeholder="A word, a smell, what someone said"
      placeholderTextColor={colors.mutedForeground}
      ref={inputRef}
      scrollEnabled={false}
      selectionColor={colors.primary}
      style={{
        ...fit(17, 26, MOST),
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderRadius: borderRadius.$16,
        borderWidth: 1.5,
        color: colors.foreground,
        fontFamily: fonts.body.regular,
        minHeight: spacing.$160,
        padding: spacing.$16,
        textAlignVertical: 'top',
      }}
    />
  );
};
