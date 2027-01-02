// eslint-disable-next-line no-restricted-imports -- only the text size is read
import { useWindowDimensions } from 'react-native';

/** From this text size on, things side by side would break their words apart. */
const LARGE = 1.5;

export const useIsLarge = (): boolean =>
  useWindowDimensions().fontScale >= LARGE;
