import { useTheme, View } from '@shared/components';
import { useCallback, useEffect, useRef, useState } from 'react';
// The shared input has no search look and no upper text size.
// eslint-disable-next-line no-restricted-imports
import { TextInput, type TextInputInstance } from 'react-native';
import { fonts } from '@/theme';
import { Glyph } from '@/ui/Glyph';
import { TextAction } from '@/ui/TextAction';
import { useTextSize } from '@/ui/useTextSize';

type Properties = { readonly onChangeText: (text: string) => void };

const MOST = 2;

export const SearchField = ({ onChangeText }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { fit } = useTextSize();
  const inputRef = useRef<TextInputInstance>(null);
  const [isEmpty, setIsEmpty] = useState(true);
  const { fontSize } = fit(17, 24, MOST);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleChange = useCallback(
    (text: string) => {
      setIsEmpty(text === '');
      onChangeText(text);
    },
    [onChangeText],
  );

  const handleClear = useCallback(() => {
    inputRef.current?.clear();
    handleChange('');
    inputRef.current?.focus();
  }, [handleChange]);

  return (
    <View
      alignItems="center"
      backgroundColor={colors.card}
      borderColor={colors.border}
      borderRadius={borderRadius.$16}
      borderWidth={1.5}
      flexDirection="row"
      gap={spacing.$12}
      paddingHorizontal={spacing.$16}
    >
      <Glyph
        color={colors.mutedForeground}
        name="magnify"
        size={22}
      />
      <TextInput
        accessibilityLabel="Search"
        accessibilityRole="search"
        autoCorrect={false}
        cursorColor={colors.primary}
        onChangeText={handleChange}
        placeholder="A word, a place, a month"
        placeholderTextColor={colors.mutedForeground}
        ref={inputRef}
        returnKeyType="search"
        selectionColor={colors.primary}
        style={{
          color: colors.foreground,
          flex: 1,
          fontFamily: fonts.body.regular,
          fontSize,
          minHeight: spacing.$56,
        }}
      />
      {isEmpty ? null : (
        <TextAction
          onPress={handleClear}
          title="Clear"
        />
      )}
    </View>
  );
};
