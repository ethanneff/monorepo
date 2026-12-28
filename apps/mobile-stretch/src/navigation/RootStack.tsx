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
  const { fontScale } = useTextSize();
  const isReduced = useReducedMotion();
  // An iPhone never grows this title by itself. Android always does.
  const scale =
    Platform.OS === 'ios' ? Math.min(MOST_TITLE, Math.max(1, fontScale)) : 1;

  return (
    <Navigator
      screenOptions={{
        animation: isReduced ? 'fade' : 'default',
        headerBackButtonDisplayMode: 'minimal',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: {
          fontFamily: fonts.headings.semibold,
          fontSize: TITLE_SIZE * scale,
          fontWeight: '600',
        },
      }}
    />
  );
};
