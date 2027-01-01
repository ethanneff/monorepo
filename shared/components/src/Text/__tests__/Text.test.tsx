import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import {
  Platform,
  type StyleProp,
  StyleSheet,
  type TextStyle,
} from 'react-native';
import { configureTheme } from '../../Theme/configureTheme';
import { Text } from '../Text';
import { type Variant } from '../utilities';

const getStyle = async (variant: Variant) => {
  await render(
    <Text
      title="Hello"
      variant={variant}
    />,
  );
  return StyleSheet.flatten(
    screen.getByText('Hello').props.style as StyleProp<TextStyle>,
  );
};

describe('text', () => {
  afterEach(() => {
    configureTheme({});
    jest.restoreAllMocks();
  });

  it("grows with the phone's text size", async () => {
    await render(<Text title="Hello" />);

    expect(screen.getByText('Hello').props.allowFontScaling).not.toBe(false);
  });

  it.each<[Variant, string]>([
    ['h1', '800'],
    ['h2', '600'],
    ['h3', '600'],
    ['h4', '600'],
    ['p', '400'],
    ['small', '500'],
  ])(
    'shows %s in the system font at weight %s when the app has no fonts',
    async (variant, fontWeight) => {
      const style = await getStyle(variant);

      expect(style?.fontFamily).toBeUndefined();
      expect(style?.fontWeight).toBe(fontWeight);
    },
  );

  it.each<[Variant, string, string]>([
    ['h1', 'Display', '800'],
    ['h2', 'Display', '600'],
    ['p', 'Reading', '400'],
  ])('shows %s in the font the app chose', async (variant, family, weight) => {
    configureTheme(
      {},
      {
        fonts: {
          body: { regular: 'Reading' },
          headings: { extrabold: 'Display', semibold: 'Display' },
        },
      },
    );

    await expect(getStyle(variant)).resolves.toMatchObject({
      fontFamily: family,
      fontWeight: weight,
    });
  });

  it('keeps the right weight where the app has no font for it', async () => {
    configureTheme({}, { fonts: { body: { regular: 'Reading' } } });
    const style = await getStyle('small');

    expect(style?.fontFamily).toBeUndefined();
    expect(style?.fontWeight).toBe('500');
  });

  it("leaves the web apps' text as it is", async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const style = await getStyle('h1');

    expect(style?.fontFamily).toBeUndefined();
    expect(style?.fontWeight).toBeUndefined();
  });
});
