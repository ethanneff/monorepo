import { type IconName, Touchable, useTheme, View } from '@shared/components';
import { type ViewStyle } from 'react-native';
import { Glyph } from './Glyph';
import { icons } from './icons';
import { RowParts } from './RowParts';
import { SwitchMark } from './SwitchMark';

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
  const isSwitch = isOn !== undefined;
  const label = [title, detail, value]
    .filter((part) => part !== undefined)
    .join(', ');
  const style = {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.$16,
    minHeight: spacing.$56,
    paddingVertical: spacing.$8,
  } satisfies ViewStyle;
  const parts = (
    <RowParts
      detail={detail}
      icon={icon}
      isDestructive={isDestructive}
      title={title}
      value={value}
    />
  );

  // A button that is off would be read out as something the person can't use.
  return onPress ? (
    <Touchable
      accessibilityLabel={label}
      accessibilityRole={isSwitch ? 'switch' : 'button'}
      accessibilityState={isSwitch ? { checked: isOn } : undefined}
      activeOpacity={0.6}
      onPress={onPress}
      style={style}
    >
      {parts}
      {isSwitch ? (
        <SwitchMark isOn={isOn} />
      ) : (
        <Glyph
          color={colors.mutedForeground}
          name={icons.open}
        />
      )}
    </Touchable>
  ) : (
    <View
      accessibilityLabel={label}
      accessibilityRole="text"
      accessible
      style={style}
    >
      {parts}
    </View>
  );
};
