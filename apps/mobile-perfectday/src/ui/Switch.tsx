import { Touchable, useTheme, View } from '@shared/components';
import { Words } from './Words';

type Properties = {
  readonly detail: string;
  readonly isOn: boolean;
  readonly label: string;
  readonly onPress: () => void;
};

const KNOB = 26;

/** A setting that is on or off. All of its row switches it. */
export const Switch = ({ detail, isOn, label, onPress }: Properties) => {
  const { colors } = useTheme();

  return (
    <Touchable
      accessibilityHint={detail}
      accessibilityLabel={label}
      accessibilityRole="switch"
      accessibilityState={{ checked: isOn }}
      onPress={onPress}
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        gap: 12,
        minHeight: 56,
      }}
    >
      <View flex={1}>
        <Words
          strong
          title={label}
        />
        <Words
          color="mutedForeground"
          title={detail}
          variant="note"
        />
      </View>
      <View
        alignItems={isOn ? 'flex-end' : 'flex-start'}
        backgroundColor={isOn ? colors.accent : colors.input}
        borderRadius={KNOB}
        padding={3}
        width={KNOB * 2}
      >
        <View
          backgroundColor={colors.card}
          borderRadius={KNOB}
          height={KNOB}
          width={KNOB}
        />
      </View>
    </Touchable>
  );
};
