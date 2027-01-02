// eslint-disable-next-line no-restricted-imports -- only the height is read
import { useWindowDimensions } from 'react-native';

/** Below this height the pet would push the steps off the screen. */
const SHORT = 700;

export const useIsShort = (): boolean => useWindowDimensions().height < SHORT;
