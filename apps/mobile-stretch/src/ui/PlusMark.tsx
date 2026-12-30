import { useTheme, View } from '@shared/components';
import { Words } from './Words';

type Properties = {
  /** On something chosen, which has the mark's own color. */
  readonly isOnAccent?: boolean;
};

/** Marks what is part of Oddquest+. */
export const PlusMark = ({ isOnAccent = false }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();

  return (
    <View
      backgroundColor={isOnAccent ? colors.card : colors.accent}
      borderRadius={borderRadius.$9999}
      paddingHorizontal={spacing.$10}
      paddingVertical={spacing.$2}
    >
      <Words
        color={isOnAccent ? 'cardForeground' : 'accentForeground'}
        size="detail"
        title="Oddquest+"
      />
    </View>
  );
};
