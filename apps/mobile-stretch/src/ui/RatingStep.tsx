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
        backgroundColor: isChecked ? colors.primary : colors.card,
        borderColor: isChecked ? colors.primary : colors.border,
        borderRadius: borderRadius.$16,
        borderWidth: 1.5,
        flex: 1,
        height: spacing.$64,
        justifyContent: 'center',
      }}
    >
      <View
        backgroundColor={isChecked ? colors.primaryForeground : colors.primary}
        borderRadius={4}
        height={6}
        width={`${value * 14}%`}
      />
    </Touchable>
  );
};
