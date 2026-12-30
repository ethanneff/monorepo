import { jest } from '@jest/globals';
import { act, screen, within } from '@testing-library/react-native';
import { Dimensions, StyleSheet, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const noop = () => undefined;

/** The largest text an iPhone offers is about 3.6 times the normal size. */
export const LARGEST_TEXT = 3.571;

/** What a page offers its parts, to see what they ask of it. */
export const makeReveal = () => ({
  cuts: jest.fn(() => false),
  end: jest.fn(),
  follow: jest.fn(),
  show: jest.fn(),
  start: jest.fn(),
  watch: () => noop,
});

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

/** Taps without waiting for what follows, which can wait for `answer`. */
export const pressAndGo = async (
  button: ReturnType<typeof screen.getByRole>,
): Promise<void> => {
  const { onClick } = button.props as { onClick: (event: object) => void };

  await act(async () => {
    onClick({});
    await Promise.resolve();
  });
};

/** The question `ConfirmBox` shows, if there is one. */
export const findBox = () =>
  screen.container.queryAll(({ type }) => type === 'Modal').at(0);

/** Taps an answer of the question on screen. */
export const answer = async (title: string): Promise<void> => {
  const box = findBox();

  if (!box) throw new Error('Nothing is asked');

  await pressAndGo(within(box).getByRole('button', { name: title }));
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
