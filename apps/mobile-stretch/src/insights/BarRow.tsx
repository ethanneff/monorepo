import { type IconName, useTheme, View } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { type Ref } from 'react';
import { type HostInstance } from 'react-native';
import { Glyph } from '@/ui/Glyph';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { StretchBar } from './StretchBar';

type Properties = {
  readonly color?: ColorName;
  /** A few quiet words after the label. */
  readonly detail?: string;
  readonly icon?: IconName;
  readonly label: string;
  /** From 0 to 5, or missing when there is nothing to draw. */
  readonly length?: number;
  readonly ref?: Ref<HostInstance>;
  /** What the bar shows, in words. */
  readonly value: string;
};

/** A line that stretches as far as something felt long, with its words. */
export const BarRow = ({
  color = 'primary',
  detail,
  icon,
  label,
  length = 0,
  ref,
  value,
}: Properties) => {
  const { colors, spacing } = useTheme();
  const { isLarge } = useTextSize();

  return (
    <View
      accessibilityLabel={[label, value, detail]
        .filter((part) => part !== undefined)
        .join(', ')}
      accessible
      gap={spacing.$8}
      ref={ref}
    >
      <View
        alignItems={isLarge ? 'flex-start' : 'center'}
        flexDirection={isLarge ? 'column' : 'row'}
        gap={isLarge ? 0 : spacing.$8}
      >
        {icon ? (
          <Glyph
            color={colors[color]}
            name={icon}
            size="small"
          />
        ) : null}
        <View
          alignItems="baseline"
          columnGap={spacing.$8}
          flex={isLarge ? undefined : 1}
          flexDirection="row"
          flexWrap="wrap"
        >
          <Words
            size="strong"
            title={label}
          />
          {detail === undefined ? null : (
            <Words
              size="detail"
              title={detail}
            />
          )}
        </View>
        <Words title={value} />
      </View>
      <StretchBar
        color={colors[color]}
        share={length / 5}
      />
    </View>
  );
};
