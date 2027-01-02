import { Icon, Touchable, useTheme } from '@shared/components';

type Properties = {
  readonly isOff: boolean;
  readonly name: string;
  readonly onPress: () => void;
  readonly way: 'left' | 'right';
};

/** Turns the calendar back or forward. */
export const CalendarArrow = ({ isOff, name, onPress, way }: Properties) => {
  const { colors } = useTheme();

  return (
    <Touchable
      accessibilityLabel={name}
      accessibilityRole="button"
      accessibilityState={{ disabled: isOff }}
      disabled={isOff}
      onPress={onPress}
      style={{
        alignItems: 'center',
        height: 48,
        justifyContent: 'center',
        opacity: isOff ? 0.35 : 1,
        width: 48,
      }}
    >
      <Icon
        color={colors.foreground}
        name={`chevron-${way}`}
        size={28}
      />
    </Touchable>
  );
};
