import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import {
  Platform,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { Toggle } from '../Toggle';

const noop = () => undefined;

const getStyle = () =>
  StyleSheet.flatten(
    screen.getByRole('switch').props.style as StyleProp<ViewStyle>,
  );

describe('toggle', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([true, false])(
    'is announced as a switch with its name and checked: %s',
    async (checked) => {
      await render(
        <Toggle
          accessibilityLabel="Dark mode"
          checked={checked}
          onPress={noop}
        />,
      );

      expect(
        screen.getByRole('switch', { checked, name: 'Dark mode' }),
      ).toBeTruthy();
    },
  );

  it('changes once when tapped', async () => {
    const handlePress = jest.fn();
    await render(
      <Toggle
        accessibilityLabel="Dark mode"
        checked={false}
        onPress={handlePress}
      />,
    );
    await userEvent.press(screen.getByRole('switch'));

    expect(handlePress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['ios', 44],
    ['android', 48],
  ] as const)('is large enough to tap on %s', async (os, size) => {
    jest.replaceProperty(Platform, 'OS', os);
    await render(
      <Toggle
        accessibilityLabel="Dark mode"
        checked
        onPress={noop}
      />,
    );

    expect(getStyle()).toMatchObject({ minHeight: size, minWidth: size });
  });
});
