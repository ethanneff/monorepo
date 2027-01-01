import { Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { type Rating } from '@/types';
import { Glyph } from './Glyph';

type Properties = {
  readonly isChecked: boolean;
  readonly meaning?: string;
  readonly onChange: (value: Rating) => void;
  readonly value: Rating;
};

export const RatingStep = ({
  isChecked,
  meaning,
  onChange,
  value,
}: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();

  const handlePress = useCallback(() => {
    onChange(value);
  }, [onChange, value]);

  return (
    <Touchable
      accessibilityLabel={[`${value} of 5`, meaning]
        .filter((part) => part !== undefined)
        .join(', ')}
      accessibilityRole="radio"
      accessibilityState={{ checked: isChecked }}
      activeOpacity={0.6}
      onPress={handlePress}
      style={{
        alignItems: 'center',
        backgroundColor: isChecked ? colors.accent : colors.card,
        borderColor: isChecked ? colors.primary : colors.input,
        borderRadius: borderRadius.$16,
        borderWidth: 1,
        flex: 1,
        gap: spacing.$8,
        justifyContent: 'center',
        minHeight: spacing.$64,
      }}
    >
      <View
        backgroundColor={colors.primary}
        borderRadius={borderRadius.$9999}
        height={6}
        width={`${value * 14}%`}
      />
      <Glyph
        color={isChecked ? colors.primary : colors.mutedForeground}
        name={isChecked ? 'radiobox-marked' : 'radiobox-blank'}
        size="small"
      />
    </Touchable>
  );
};
