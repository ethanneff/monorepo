import { Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { type Rating } from '@/types';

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
        // Nothing else marks the answer for someone who doesn't see the colors.
        borderWidth: isChecked ? 2.5 : 1,
        flex: 1,
        height: spacing.$64,
        justifyContent: 'center',
      }}
    >
      <View
        backgroundColor={colors.primary}
        borderRadius={borderRadius.$9999}
        height={6}
        width={`${value * 14}%`}
      />
    </Touchable>
  );
};
