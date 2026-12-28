import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
// The shared field has no larger text and no place for a code.
// eslint-disable-next-line no-restricted-imports
import { TextInput, type TextInputProps } from 'react-native';
import { fonts } from '@/theme';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';

type Properties = Pick<
  TextInputProps,
  | 'autoComplete'
  | 'keyboardType'
  | 'onSubmitEditing'
  | 'placeholder'
  | 'returnKeyType'
  | 'textContentType'
> & {
  /** Big and spread out, for a code. */
  readonly isCode?: boolean;
  readonly label: string;
  readonly onChange: (text: string) => void;
  readonly value: string;
};

/** One line to type an email address or a code in. */
export const Field = ({
  autoComplete,
  isCode = false,
  keyboardType,
  label,
  onChange,
  onSubmitEditing,
  placeholder,
  returnKeyType,
  textContentType,
  value,
}: Properties) => {
  const { borderRadius, colors } = useTheme();
  const { fit } = useTextSize();
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
  }, []);

  return (
    <View gap={spacing.$8}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Words
          size="strong"
          title={label}
        />
      </View>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoComplete={autoComplete}
        autoCorrect={false}
        // The code is all this screen waits for, and its keyboard offers it.
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus={isCode}
        cursorColor={colors.primary}
        keyboardType={keyboardType}
        onBlur={handleBlur}
        onChangeText={onChange}
        onFocus={handleFocus}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        returnKeyType={returnKeyType}
        selectionColor={colors.primary}
        style={{
          ...(isCode ? fit(28, 36, 1.4) : fit(18, 24, 2)),
          backgroundColor: colors.card,
          borderColor: isFocused ? colors.primary : colors.border,
          borderRadius: borderRadius.$16,
          borderWidth: 1.5,
          color: colors.foreground,
          fontFamily: fonts.body.medium,
          // A line height moves the text of a one-line field off its middle.
          lineHeight: undefined,
          minHeight: 64,
          paddingHorizontal: spacing.$16,
          paddingVertical: spacing.$12,
          ...(isCode && {
            fontVariant: ['tabular-nums'],
            letterSpacing: spacing.$8,
          }),
        }}
        textContentType={textContentType}
        value={value}
      />
    </View>
  );
};
