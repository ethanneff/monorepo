import { jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const noop = () => undefined;

/** The largest text an iPhone offers is about 3.6 times the normal size. */
export const LARGEST_TEXT = 3.571;

/** Call before rendering. */
export const setTextSize = (fontScale: number): void => {
  const window = { fontScale, height: 667, scale: 2, width: 375 };

  Dimensions.set({ screen: window, window });
};

export const setInsets = (insets: { bottom: number; top: number }): void => {
  jest.mocked(useSafeAreaInsets).mockReturnValue({
    left: 0,
    right: 0,
    ...insets,
  });
};

/** The styles of everything on screen that match, from the outside in. */
export const getStyles = (
  matches: (style: ViewStyle) => boolean,
): ViewStyle[] =>
  screen.container
    .queryAll(() => true)
    .map(
      ({ props }) =>
        StyleSheet.flatten((props as { style?: ViewStyle }).style) ?? {},
    )
    .filter((style) => matches(style));
