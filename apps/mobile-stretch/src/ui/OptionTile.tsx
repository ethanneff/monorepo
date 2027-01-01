import { type IconName, Touchable, useTheme, View } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { Glyph } from './Glyph';
import { PlusMark } from './PlusMark';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly checked: boolean;
  readonly detail?: string;
  readonly icon?: IconName;
  readonly iconColor?: ColorName;
  /** Marks what is part of Oddquest+, for someone without it. */
  readonly isPaid?: boolean;
  readonly onPress: () => void;
  /** `radio` when only one can be chosen, `checkbox` when several can. */
  readonly role: 'checkbox' | 'radio';
  readonly title: string;
};

const marks: Record<Properties['role'], [checked: IconName, not: IconName]> = {
  checkbox: ['checkbox-marked', 'checkbox-blank-outline'],
  radio: ['radiobox-marked', 'radiobox-blank'],
};

/** An answer to choose, with room for a sentence under its title. */
export const OptionTile = ({
  checked,
  detail,
  icon,
  iconColor = 'primary',
  isPaid = false,
  onPress,
  role,
  title,
}: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { isLarge } = useTextSize();
  const [checkedMark, uncheckedMark] = marks[role];
  // Between two icons, large words would break in the middle.
  const isTall = isLarge && icon !== undefined;
  const mark = (
    <Glyph
      color={checked ? colors.primary : colors.mutedForeground}
      name={checked ? checkedMark : uncheckedMark}
    />
  );
  const name = (
    <Words
      color={checked ? 'accentForeground' : 'cardForeground'}
      size="strong"
      title={title}
    />
  );
  const words = (
    <View
      flex={isTall ? undefined : 1}
      gap={spacing.$2}
    >
      {isPaid ? (
        <View
          alignItems="center"
          columnGap={spacing.$8}
          flexDirection="row"
          flexWrap="wrap"
          justifyContent="space-between"
          rowGap={spacing.$4}
        >
          {name}
          <PlusMark isOnAccent={checked} />
        </View>
      ) : (
        name
      )}
      {detail === undefined ? null : (
        <Words
          size="detail"
          title={detail}
        />
      )}
    </View>
  );

  return (
    <Touchable
      accessibilityLabel={[
        title,
        isPaid ? 'part of Oddquest+' : undefined,
        detail,
      ]
        .filter((part) => part !== undefined)
        .join(', ')}
      accessibilityRole={role}
      accessibilityState={{ checked }}
      activeOpacity={0.6}
      onPress={onPress}
      style={{
        backgroundColor: checked ? colors.accent : colors.card,
        borderColor: checked ? colors.primary : colors.input,
        borderRadius: borderRadius.$16,
        borderWidth: 1,
        gap: spacing.$8,
        justifyContent: 'center',
        minHeight: spacing.$64,
        paddingHorizontal: spacing.$16,
        paddingVertical: spacing.$12,
      }}
    >
      <View
        alignItems="center"
        flexDirection="row"
        gap={spacing.$12}
        justifyContent="space-between"
      >
        {icon ? (
          <Glyph
            color={colors[iconColor]}
            name={icon}
          />
        ) : null}
        {isTall ? null : words}
        {mark}
      </View>
      {isTall ? words : null}
    </Touchable>
  );
};
