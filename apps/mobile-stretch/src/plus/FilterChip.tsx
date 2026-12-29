import { Touchable, useTheme } from '@shared/components';
import { useCallback } from 'react';
import { Glyph } from '@/ui/Glyph';
import { icons } from '@/ui/icons';
import { Words } from '@/ui/Words';

type Properties<Value> = {
  readonly checked: boolean;
  readonly onChange: (value: Value) => void;
  readonly title: string;
  readonly value: Value;
};

export const FilterChip = <Value,>({
  checked,
  onChange,
  title,
  value,
}: Properties<Value>) => {
  const { borderRadius, colors, spacing } = useTheme();

  const handlePress = useCallback(() => {
    onChange(value);
  }, [onChange, value]);

  return (
    <Touchable
      accessibilityLabel={title}
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      activeOpacity={0.6}
      onPress={handlePress}
      style={{
        alignItems: 'center',
        backgroundColor: checked ? colors.accent : colors.card,
        borderColor: checked ? colors.primary : colors.input,
        borderRadius: borderRadius.$9999,
        borderWidth: 1,
        flexDirection: 'row',
        gap: spacing.$4,
        minHeight: spacing.$48,
        paddingHorizontal: spacing.$16,
      }}
    >
      {checked ? (
        <Glyph
          color={colors.primary}
          name={icons.chosen}
          size="small"
        />
      ) : null}
      <Words
        color={checked ? 'accentForeground' : 'cardForeground'}
        size="strong"
        title={title}
      />
    </Touchable>
  );
};
