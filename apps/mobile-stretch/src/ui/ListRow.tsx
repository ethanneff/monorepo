import { type IconName, Touchable, useTheme, View } from '@shared/components';
import { Glyph } from './Glyph';
import { SwitchMark } from './SwitchMark';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly detail?: string;
  readonly icon?: IconName;
  /** For deleting and signing out. */
  readonly isDestructive?: boolean;
  readonly title: string;
} & (
  | {
      readonly isOn: boolean;
      readonly onPress: () => void;
      readonly value?: never;
    }
  | {
      readonly isOn?: never;
      readonly onPress?: () => void;
      readonly value?: string;
    }
);

/** With `isOn` it is a switch, with `onPress` it opens something, and alone it is a fact. */
export const ListRow = ({
  detail,
  icon,
  isDestructive = false,
  isOn,
  onPress,
  title,
  value,
}: Properties) => {
  const { colors, spacing } = useTheme();
  const { isLarge } = useTextSize();
  const isSwitch = isOn !== undefined;
  const role = isSwitch ? 'switch' : 'button';
  const valueWords =
    value === undefined ? null : (
      <Words
        color="mutedForeground"
        title={value}
      />
    );

  return (
    <Touchable
      accessibilityLabel={[title, detail, value]
        .filter((part) => part !== undefined)
        .join(', ')}
      accessibilityRole={onPress ? role : 'text'}
      accessibilityState={isSwitch ? { checked: isOn } : undefined}
      activeOpacity={0.6}
      disabled={!onPress}
      onPress={onPress}
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        gap: spacing.$16,
        minHeight: spacing.$56,
        paddingVertical: spacing.$8,
      }}
    >
      {icon ? (
        <Glyph
          color={isDestructive ? colors.destructive : colors.primary}
          name={icon}
          size={24}
        />
      ) : null}
      <View
        flex={1}
        gap={spacing.$2}
      >
        <Words
          color={isDestructive ? 'destructive' : 'foreground'}
          size="strong"
          title={title}
        />
        {detail === undefined ? null : (
          <Words
            size="detail"
            title={detail}
          />
        )}
        {isLarge ? valueWords : null}
      </View>
      {isLarge ? null : valueWords}
      {isSwitch ? <SwitchMark isOn={isOn} /> : null}
      {onPress && !isSwitch ? (
        <Glyph
          color={colors.mutedForeground}
          name="chevron-right"
          size={22}
        />
      ) : null}
    </Touchable>
  );
};
