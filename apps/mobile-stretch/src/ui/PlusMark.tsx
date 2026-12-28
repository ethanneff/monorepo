import { useTheme, View } from '@shared/components';
import { Words } from './Words';

/** Marks what is part of Stretch+. */
export const PlusMark = () => {
  const { borderRadius, colors, spacing } = useTheme();

  return (
    <View
      backgroundColor={colors.accent}
      borderRadius={borderRadius.$9999}
      paddingHorizontal={spacing.$10}
      paddingVertical={spacing.$2}
    >
      <Words
        color="accentForeground"
        size="detail"
        title="Stretch+"
      />
    </View>
  );
};
