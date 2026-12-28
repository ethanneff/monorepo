import { type IconName, Touchable, useTheme, View } from '@shared/components';
import { Glyph } from './Glyph';
import { PlusMark } from './PlusMark';
import { Words } from './Words';

type Properties = {
  /** What the person gets, in one line. */
  readonly detail: string;
  readonly icon: IconName;
  /** Opens the offer. */
  readonly onPress: () => void;
  readonly title: string;
};

/** A paid feature, shown to someone on the free plan. */
export const PlusRow = ({ detail, icon, onPress, title }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();

  return (
    <Touchable
      accessibilityLabel={`${title}, part of Stretch+, ${detail}`}
      accessibilityRole="button"
      activeOpacity={0.6}
      onPress={onPress}
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderRadius: borderRadius.$16,
        borderWidth: 1.5,
        flexDirection: 'row',
        gap: spacing.$16,
        padding: spacing.$16,
      }}
    >
      <Glyph
        color={colors.primary}
        name={icon}
        size={24}
      />
      <View
        flex={1}
        gap={spacing.$2}
      >
        <View
          alignItems="center"
          columnGap={spacing.$8}
          flexDirection="row"
          flexWrap="wrap"
          justifyContent="space-between"
          rowGap={spacing.$4}
        >
          <Words
            size="strong"
            title={title}
          />
          <PlusMark />
        </View>
        <Words
          size="detail"
          title={detail}
        />
      </View>
    </Touchable>
  );
};
