import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import {
  Platform,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { Choice } from '../Choice';

const noop = () => undefined;

const findIcons = () =>
  screen.container.queryAll(({ type }) => type === 'MaterialCommunityIcons');

const getIcons = () => findIcons().map(({ props }) => props.name as string);

describe('choice', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['radio', true],
    ['radio', false],
    ['checkbox', true],
    ['checkbox', false],
  ] as const)(
    'is announced as a %s with its title and checked: %s',
    async (role, checked) => {
      await render(
        <Choice
          checked={checked}
          onPress={noop}
          role={role}
          title="Creative"
        />,
      );

      expect(
        screen.getByRole(role, { checked, name: 'Creative' }),
      ).toBeTruthy();
    },
  );

  it('reports a tap', async () => {
    const handlePress = jest.fn();
    await render(
      <Choice
        checked={false}
        onPress={handlePress}
        role="checkbox"
        title="Creative"
      />,
    );
    await userEvent.press(screen.getByRole('checkbox'));

    expect(handlePress).toHaveBeenCalledTimes(1);
  });

  it('shows that it is chosen by more than color', async () => {
    const { rerender } = await render(
      <Choice
        checked={false}
        icon="palette"
        onPress={noop}
        role="radio"
        title="Creative"
      />,
    );

    expect(getIcons()).toStrictEqual(['palette', 'radiobox-blank']);

    await rerender(
      <Choice
        checked
        icon="palette"
        onPress={noop}
        role="radio"
        title="Creative"
      />,
    );

    expect(getIcons()).toStrictEqual(['palette', 'radiobox-marked']);
  });

  it('keeps the mark on the right of a tile without an icon', async () => {
    await render(
      <Choice
        checked
        layout="tile"
        onPress={noop}
        role="radio"
        title="Creative"
      />,
    );
    const [mark] = findIcons();
    const style = StyleSheet.flatten(
      mark.parent?.props.style as StyleProp<ViewStyle>,
    );

    expect(style).toMatchObject({
      flexDirection: 'row',
      justifyContent: 'flex-end',
    });
  });

  it.each([
    ['ios', 'row', 44],
    ['ios', 'tile', 44],
    ['android', 'row', 48],
    ['android', 'tile', 48],
  ] as const)(
    'is large enough to tap on %s as a %s',
    async (os, layout, size) => {
      jest.replaceProperty(Platform, 'OS', os);
      await render(
        <Choice
          checked
          layout={layout}
          onPress={noop}
          role="radio"
          title="A"
        />,
      );
      const style = StyleSheet.flatten(
        screen.getByRole('radio').props.style as StyleProp<ViewStyle>,
      );

      expect(style).toMatchObject({ minHeight: size, minWidth: size });
    },
  );
});
