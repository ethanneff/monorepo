import { type IconName, Touchable, useTheme, View } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { Glyph } from './Glyph';
import { Words } from './Words';

type Properties = {
  readonly checked: boolean;
  readonly detail?: string;
  readonly icon?: IconName;
  readonly iconColor?: ColorName;
  readonly onPress: () => void;
  /** `radio` when only one can be chosen, `checkbox` when several can. */
  readonly role: 'checkbox' | 'radio';
  readonly title: string;
};

const marks: Record<Properties['role'], [checked: IconName, not: IconName]> = {
  checkbox: ['checkbox-marked', 'checkbox-blank-outline'],
  radio: ['radiobox-marked', 'radiobox-blank'],
};

/** The shared `Choice` with room for a sentence under its title. */
export const OptionTile = ({
  checked,
  detail,
  icon,
  iconColor = 'primary',
  onPress,
  role,
  title,
}: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const [checkedMark, uncheckedMark] = marks[role];

  return (
    <Touchable
      accessibilityLabel={[title, detail]
        .filter((part) => part !== undefined)
        .join(', ')}
      accessibilityRole={role}
      accessibilityState={{ checked }}
      activeOpacity={0.6}
      onPress={onPress}
      style={{
        alignItems: 'center',
        backgroundColor: checked ? colors.accent : colors.card,
        borderColor: checked ? colors.primary : colors.border,
        borderRadius: borderRadius.$16,
        borderWidth: 1.5,
        flexDirection: 'row',
        gap: spacing.$12,
        minHeight: spacing.$64,
        paddingHorizontal: spacing.$16,
        paddingVertical: spacing.$12,
      }}
    >
      {icon ? (
        <Glyph
          color={colors[iconColor]}
          name={icon}
          size={24}
        />
      ) : null}
      <View
        flex={1}
        gap={spacing.$2}
      >
        <Words
          color={checked ? 'accentForeground' : 'cardForeground'}
          size="strong"
          title={title}
        />
        {detail === undefined ? null : (
          <Words
            size="detail"
            title={detail}
          />
        )}
      </View>
      <Glyph
        color={checked ? colors.primary : colors.mutedForeground}
        name={checked ? checkedMark : uncheckedMark}
        size={24}
      />
    </Touchable>
  );
};
