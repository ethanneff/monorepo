import { Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { formatWeekdays } from '@/ui/format';
import { Words } from '@/ui/Words';

const SIZE = 40;

/** One day of the week to turn on or off. */
export const DayToggle = ({
  day,
  isOn,
  onToggle,
}: {
  readonly day: number;
  readonly isOn: boolean;
  readonly onToggle: (day: number) => void;
}) => {
  const { colors } = useTheme();
  const name = formatWeekdays([day]);
  const toggle = useCallback(() => {
    onToggle(day);
  }, [day, onToggle]);

  return (
    <Touchable
      accessibilityLabel={name}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isOn }}
      onPress={toggle}
      style={{
        alignItems: 'center',
        flex: 1,
        height: 48,
        justifyContent: 'center',
      }}
    >
      <View
        alignItems="center"
        backgroundColor={isOn ? colors.accent : undefined}
        borderColor={isOn ? colors.accent : colors.input}
        borderRadius={SIZE / 2}
        borderWidth={1.5}
        height={SIZE}
        justifyContent="center"
        width={SIZE}
      >
        <Words
          color={isOn ? 'accentForeground' : 'foreground'}
          fits
          strong={isOn}
          title={name.slice(0, 2)}
          variant="note"
        />
      </View>
    </Touchable>
  );
};
