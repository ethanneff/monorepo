import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import {
  Platform,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { configureTheme } from '../../Theme/configureTheme';
import { Input } from '../Input';

const noop = () => undefined;

type Properties = {
  readonly editable?: boolean;
  readonly onChangeText?: (text: string) => void;
  readonly secureTextEntry?: boolean;
};

const Field = ({
  editable = true,
  onChangeText = noop,
  secureTextEntry,
}: Properties) => (
  <Input
    autoCapitalize="none"
    autoComplete="off"
    autoCorrect={false}
    defaultValue="ethan"
    editable={editable}
    keyboardType="default"
    onChangeText={onChangeText}
    onSubmitEditing={noop}
    placeholder="Name"
    returnKeyType="done"
    secureTextEntry={secureTextEntry}
    submitBehavior="blurAndSubmit"
    textContentType="none"
  />
);

describe('input', () => {
  afterEach(() => {
    configureTheme({});
    jest.restoreAllMocks();
  });

  it('clears the text with a named button', async () => {
    const handleChangeText = jest.fn();
    await render(<Field onChangeText={handleChangeText} />);
    await userEvent.press(
      screen.getByRole('button', { disabled: false, name: 'Clear text' }),
    );

    expect(handleChangeText).toHaveBeenCalledWith('');
    expect(screen.getByPlaceholderText('Name').props.value).toBe('');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('cannot clear text that cannot be edited', async () => {
    const handleChangeText = jest.fn();
    await render(
      <Field
        editable={false}
        onChangeText={handleChangeText}
      />,
    );
    await userEvent.press(
      screen.getByRole('button', { disabled: true, name: 'Clear text' }),
    );

    expect(handleChangeText).not.toHaveBeenCalled();
  });

  it('says whether the button shows or hides a password', async () => {
    await render(<Field secureTextEntry />);
    await userEvent.press(
      screen.getByRole('button', { name: 'Show password' }),
    );

    expect(screen.getByRole('button', { name: 'Hide password' })).toBeTruthy();
    expect(screen.getByPlaceholderText('Name').props.secureTextEntry).toBe(
      false,
    );
  });

  it.each([
    ['ios', 44],
    ['android', 48],
  ] as const)('has a button large enough to tap on %s', async (os, size) => {
    jest.replaceProperty(Platform, 'OS', os);
    await render(<Field />);
    const style = StyleSheet.flatten(
      screen.getByRole('button').props.style as StyleProp<ViewStyle>,
    );

    expect(style).toMatchObject({ height: size, width: size });
  });

  it.each([
    ['ios', 44],
    ['android', 48],
  ] as const)('keeps text clear of the button on %s', async (os, size) => {
    jest.replaceProperty(Platform, 'OS', os);
    await render(<Field />);
    const style = StyleSheet.flatten(
      screen.getByPlaceholderText('Name').props.style as StyleProp<ViewStyle>,
    );

    expect(style).toMatchObject({ paddingRight: size });
  });

  it("uses the app's reading font", async () => {
    configureTheme({}, { fonts: { body: { regular: 'Reading' } } });
    await render(<Field />);
    const style = StyleSheet.flatten(
      screen.getByPlaceholderText('Name').props.style as StyleProp<ViewStyle>,
    );

    expect(style).toMatchObject({ fontFamily: 'Reading' });
  });
});
