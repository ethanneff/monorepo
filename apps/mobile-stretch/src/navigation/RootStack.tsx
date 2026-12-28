import { useReducedMotion, useTheme } from '@shared/components';
import { type ComponentProps } from 'react';
import { Platform } from 'react-native';
import { fonts } from '@/theme';
import { useTextSize } from '@/ui/useTextSize';
import { type stack } from './stack';

type Properties = {
  readonly Navigator: ComponentProps<
    Parameters<typeof stack.with>[0]
  >['Navigator'];
};

const TITLE_SIZE = 17;
/** More would not fit beside the back button. */
const MOST_TITLE = 1.4;

/** How every screen comes in, and the bar above it. */
export const RootStack = ({ Navigator }: Properties) => {
  const { colors } = useTheme();
  const { fit, fontScale } = useTextSize();
  const isReduced = useReducedMotion();
  const { fontSize } = fit(TITLE_SIZE, TITLE_SIZE, MOST_TITLE);

  return (
    <Navigator
      screenOptions={{
        animation: isReduced ? 'fade' : 'default',
        headerBackButtonDisplayMode: 'minimal',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: {
          fontFamily: fonts.headings.semibold,
          // Android grows this title by itself, and an iPhone never does.
          fontSize: Platform.OS === 'ios' ? fontSize * fontScale : fontSize,
          fontWeight: '600',
        },
      }}
    />
  );
};
