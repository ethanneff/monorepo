import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
// The shared field has one line and no room for a longer note.
// eslint-disable-next-line no-restricted-imports
import { TextInput } from 'react-native';
import { fonts } from '@/theme';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';

type Properties = {
  readonly defaultValue: string;
  readonly onChange: (text: string) => void;
};

const LABEL = 'Add a note, if you like';

export const NoteField = ({ defaultValue, onChange }: Properties) => {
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
          title={LABEL}
        />
      </View>
      <TextInput
        accessibilityLabel={LABEL}
        cursorColor={colors.primary}
        defaultValue={defaultValue}
        multiline
        onBlur={handleBlur}
        onChangeText={onChange}
        onFocus={handleFocus}
        placeholder="What do you want to remember?"
        placeholderTextColor={colors.mutedForeground}
        selectionColor={colors.primary}
        style={{
          ...fit(16, 24, 2.2),
          backgroundColor: colors.card,
          borderColor: isFocused ? colors.primary : colors.border,
          borderRadius: borderRadius.$16,
          borderWidth: 1.5,
          color: colors.foreground,
          fontFamily: fonts.body.regular,
          minHeight: 104,
          padding: spacing.$16,
          paddingTop: spacing.$16,
          textAlignVertical: 'top',
        }}
      />
    </View>
  );
};
