import { Touchable, useTheme, View } from '@shared/components';
import { type Package } from '@shared/services';
import { useCallback } from 'react';
import { Glyph } from '@/ui/Glyph';
import { textSizes } from '@/ui/textSizes';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { getPlanCopy } from './priceCopy';

type Properties = {
  readonly checked: boolean;
  /** Whether it shares its row with the other plan. */
  readonly isBeside: boolean;
  readonly item: Package;
  readonly onChoose: (item: Package) => void;
};

/** A plan to choose. The chosen one has the largest price on the screen. */
export const PlanTile = ({ checked, isBeside, item, onChoose }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { fit, fontScale } = useTextSize();
  const { period, price, trialDays } = item;
  const { perMonth, title } = getPlanCopy(item);
  const color = checked ? 'accentForeground' : 'cardForeground';
  const details = [
    trialDays ? `after ${trialDays} free days` : undefined,
    perMonth,
  ].filter((detail) => detail !== undefined);
  // The room a chosen price takes, so choosing moves nothing.
  const { fontSize, lineHeight, most } = textSizes.number;
  const room = fit(fontSize, lineHeight, most).lineHeight * fontScale;

  const handlePress = useCallback(() => {
    onChoose(item);
  }, [item, onChoose]);

  return (
    <Touchable
      accessibilityLabel={[title, `${price} a ${period}`, ...details]
        .join(', ')
        .replace('/', ' a ')}
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      activeOpacity={0.6}
      onPress={handlePress}
      style={{
        backgroundColor: checked ? colors.accent : colors.card,
        borderColor: checked ? colors.primary : colors.input,
        borderRadius: borderRadius.$16,
        borderWidth: 1,
        flex: isBeside ? 1 : undefined,
        padding: spacing.$12,
      }}
    >
      <View
        alignItems="center"
        flexDirection="row"
        gap={spacing.$8}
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
        />
      </View>
      <View
        justifyContent="center"
        minHeight={room}
      >
        <Words
          color={color}
          size={checked ? 'number' : 'meterSmall'}
          title={price}
        />
      </View>
      <Words
        color={color}
        title={`a ${period}`}
      />
      {details.map((detail) => (
        <Words
          color={checked ? 'accentForeground' : 'mutedForeground'}
          key={detail}
          size="detail"
          title={detail}
        />
      ))}
    </Touchable>
  );
};
