import { Touchable, useTheme, View } from '@shared/components';
import { type Package } from '@shared/services';
import { useCallback } from 'react';
import { Glyph } from '@/ui/Glyph';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { getPlanCopy } from './priceCopy';

type Properties = {
  readonly checked: boolean;
  readonly item: Package;
  readonly onChoose: (item: Package) => void;
};

/** A plan to choose. The chosen one has the largest price on the screen. */
export const PlanTile = ({ checked, item, onChoose }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { fit, fontScale } = useTextSize();
  const { period, price } = item;
  const { perMonth, title } = getPlanCopy(item);
  const color = checked ? 'accentForeground' : 'cardForeground';
  // The room a chosen price takes, so choosing moves nothing.
  const room = fit(34, 40, 1.6).lineHeight * fontScale;

  const handlePress = useCallback(() => {
    onChoose(item);
  }, [item, onChoose]);

  return (
    <Touchable
      accessibilityLabel={[title, `${price} a ${period}`, perMonth]
        .filter((part) => part !== undefined)
        .join(', ')
        .replace('/', ' a ')}
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      activeOpacity={0.6}
      onPress={handlePress}
      style={{
        backgroundColor: checked ? colors.accent : colors.card,
        borderColor: checked ? colors.primary : colors.border,
        borderRadius: borderRadius.$16,
        borderWidth: 1.5,
        paddingHorizontal: spacing.$16,
        paddingVertical: spacing.$12,
      }}
    >
      <View
        alignItems="center"
        flexDirection="row"
        gap={spacing.$12}
      >
        <View flex={1}>
          <Words
            color={color}
            size="strong"
            title={title}
          />
        </View>
        <Glyph
          color={checked ? colors.primary : colors.mutedForeground}
          name={checked ? 'radiobox-marked' : 'radiobox-blank'}
          size={24}
        />
      </View>
      <View
        alignContent="center"
        alignItems="center"
        columnGap={spacing.$8}
        flexDirection="row"
        flexWrap="wrap"
        minHeight={room}
      >
        <Words
          color={color}
          size={checked ? 'number' : 'meterSmall'}
          title={price}
        />
        <Words
          color={color}
          title={`a ${period}`}
        />
        {perMonth === undefined ? null : (
          <Words
            color={checked ? 'accentForeground' : 'mutedForeground'}
            size="detail"
            title={perMonth}
          />
        )}
      </View>
    </Touchable>
  );
};
