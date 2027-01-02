import { useTheme, View } from '@shared/components';

type Properties = { readonly isLow?: boolean; readonly share: number };

/** How much of something is done. The words beside it say the same. */
export const Bar = ({ isLow = false, share }: Properties) => {
  const { colors } = useTheme();

  return (
    <View
      backgroundColor={colors.border}
      borderRadius={6}
      height={12}
      overflow="hidden"
    >
      <View
        backgroundColor={isLow ? colors.chart1 : colors.accent}
        borderRadius={6}
        height={12}
        width={`${Math.round(Math.min(1, Math.max(0, share)) * 100)}%`}
      />
    </View>
  );
};
