import { Touchable, useTheme } from '@shared/components';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { formatTime } from './formatTime';

type Properties = {
  readonly isChecked: boolean;
  readonly onPress: () => void;
  readonly time: { hour: number; minute: number };
  readonly title: string;
};

export const TimePreset = ({ isChecked, onPress, time, title }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { isLarge } = useTextSize();

  return (
    <Touchable
      accessibilityLabel={`${title}, ${formatTime(time)}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: isChecked }}
      activeOpacity={0.6}
      onPress={onPress}
      style={{
        alignItems: 'center',
        backgroundColor: isChecked ? colors.accent : colors.card,
        borderColor: isChecked ? colors.primary : colors.border,
        borderRadius: borderRadius.$16,
        borderWidth: 1.5,
        flex: isLarge ? undefined : 1,
        justifyContent: 'center',
        minHeight: spacing.$56,
        padding: spacing.$8,
      }}
    >
      <Words
        color={isChecked ? 'accentForeground' : 'cardForeground'}
        size="strong"
        textAlign="center"
        title={title}
      />
    </Touchable>
  );
};
