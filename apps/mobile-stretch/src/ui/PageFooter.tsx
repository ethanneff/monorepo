import { useTheme, View } from '@shared/components';
import { type ComponentProps, type ReactNode } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { FooterActions } from './FooterActions';
import { FooterEdge } from './FooterEdge';
import { FOOTER_TOP } from './useFooterRoom';

type Properties = ComponentProps<typeof FooterEdge> & {
  /** What the keyboard hides of the page before it reaches the footer. */
  readonly covered: number;
  readonly main: ReactNode;
  readonly onLayout: (event: LayoutChangeEvent) => void;
  readonly paddingBottom: number;
  readonly second?: ReactNode;
};

/** The actions of a page, at the bottom of the screen or on the keyboard. */
export const PageFooter = ({
  below,
  covered,
  main,
  onLayout,
  paddingBottom,
  second,
}: Properties) => {
  const { colors, spacing } = useTheme();
  const { height, progress } = useReanimatedKeyboardAnimation();

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: height.value + covered * progress.value }],
  }));

  return (
    <Animated.View
      onLayout={onLayout}
      style={style}
    >
      <View
        backgroundColor={colors.background}
        gap={spacing.$4}
        paddingBottom={paddingBottom}
        paddingHorizontal={spacing.$24}
        paddingTop={FOOTER_TOP}
      >
        <FooterActions
          main={main}
          second={second}
        />
      </View>
      <FooterEdge below={below} />
    </Animated.View>
  );
};
