import { useTheme } from '@shared/components';
import { StyleSheet } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

type Properties = {
  /** How much of the page is behind the footer. */
  readonly below: SharedValue<number>;
};

/**
The line on top of a footer while something is behind it. A fade to the page's
color would paint over cards and photos.
*/
export const FooterEdge = ({ below }: Properties) => {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => ({ opacity: below.value > 1 ? 1 : 0 }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          backgroundColor: colors.border,
          height: StyleSheet.hairlineWidth * 2,
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        style,
      ]}
    />
  );
};
