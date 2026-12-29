import { TabBarLayoutContext } from '@react-navigation/bottom-tabs';
import { spacing } from '@shared/utils';
import { use } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTextSize } from './useTextSize';

const SPACE_ON_KEYBOARD = 12;
/** The room over a footer. */
export const FOOTER_TOP = spacing.$8;

/** The room under a page and its footer. */
export const useFooterRoom = () => {
  const { isShort } = useTextSize();
  const insets = useSafeAreaInsets();
  const tabBar = use(TabBarLayoutContext);
  const bottom = tabBar === undefined ? insets.bottom : 0;
  const footerBottom = Math.max(bottom, isShort ? spacing.$12 : spacing.$16);

  return {
    /** What the phone keeps for itself. A tab bar already leaves it free. */
    bottom,
    /** What the keyboard hides before it reaches the footer. */
    covered: (tabBar?.height ?? 0) + footerBottom - SPACE_ON_KEYBOARD,
    footerBottom,
  };
};
