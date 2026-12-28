import { type IconName, Touchable, useTheme } from '@shared/components';
import { Glyph } from '@/ui/Glyph';

type Properties = {
  readonly icon: IconName;
  readonly onPress: () => void;
  readonly title: string;
  /** The time now. A screen reader says it again when it changes. */
  readonly value: string;
};

export const TimeStep = ({ icon, onPress, title, value }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();

  return (
    <Touchable
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityValue={{ text: value }}
      activeOpacity={0.6}
      onPress={onPress}
      style={{
        alignItems: 'center',
        borderColor: colors.border,
        borderRadius: borderRadius.$9999,
        borderWidth: 1.5,
        height: spacing.$56,
        justifyContent: 'center',
        width: spacing.$56,
      }}
    >
      <Glyph
        color={colors.primary}
        name={icon}
        size={24}
      />
    </Touchable>
  );
};
