import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  Platform,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { Button } from '../Button';

const noop = () => undefined;

const getStyle = () =>
  StyleSheet.flatten(
    screen.getByRole('button').props.style as StyleProp<ViewStyle>,
  );

describe('button', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is announced as a button with its title and hint', async () => {
    await render(
      <Button
        accessibilityHint="Saves today as a memory"
        onPress={noop}
        title="Done"
        variant="primary"
      />,
    );
    const button = screen.getByRole('button', {
      busy: false,
      disabled: false,
      name: 'Done',
    });

    expect(button.props.accessibilityHint).toBe('Saves today as a memory');
  });

  it('is announced as disabled', async () => {
    await render(
      <Button
        disabled
        onPress={noop}
        title="Done"
        variant="primary"
      />,
    );

    expect(
      screen.getByRole('button', { disabled: true, name: 'Done' }),
    ).toBeTruthy();
  });

  it('is busy and ignores taps while loading', async () => {
    const handlePress = jest.fn();
    await render(
      <Button
        disabled={false}
        loading
        onPress={handlePress}
        title="Buy"
        variant="primary"
      />,
    );
    const button = screen.getByRole('button', {
      busy: true,
      disabled: true,
      name: 'Buy',
    });
    await fireEvent.press(button);

    expect(handlePress).not.toHaveBeenCalled();
  });

  it('is at least 44 points on iPhone', async () => {
    await render(
      <Button
        onPress={noop}
        size="medium"
        title="OK"
        variant="link"
      />,
    );

    expect(getStyle()).toMatchObject({ minHeight: 44, minWidth: 44 });
  });

  it('is at least 48 points on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await render(
      <Button
        onPress={noop}
        title="OK"
        variant="link"
      />,
    );

    expect(getStyle()).toMatchObject({ minHeight: 48, minWidth: 48 });
  });
});
