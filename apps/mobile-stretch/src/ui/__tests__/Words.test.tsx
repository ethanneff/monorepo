import { beforeEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { type ComponentProps } from 'react';
import { type StyleProp, StyleSheet, type TextStyle } from 'react-native';
import { LARGEST_TEXT, setTextSize } from '../testing';
import { Words } from '../Words';

const getStyle = async (size: ComponentProps<typeof Words>['size']) => {
  await render(
    <Words
      size={size}
      title="30 Days of Courage"
    />,
  );

  return (
    StyleSheet.flatten(
      screen.getByText('30 Days of Courage').props
        .style as StyleProp<TextStyle>,
    ) ?? {}
  );
};

describe('words', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it.each(['title', 'section', 'challenge'] as const)(
    'keeps the digits of a %s on the line',
    async (size) => {
      await expect(getStyle(size)).resolves.toMatchObject({
        fontVariant: ['lining-nums'],
      });
    },
  );

  it.each([1, LARGEST_TEXT])(
    'shows which words matter most at %s times the size',
    async (textSize) => {
      setTextSize(textSize);
      const shown: number[] = [];

      for (const size of ['title', 'section', 'body', 'detail'] as const) {
        // eslint-disable-next-line no-await-in-loop -- one screen at a time
        const { fontSize = 0 } = await getStyle(size);
        shown.push(fontSize);
      }

      const [title = 0, section = 0, body = 0, detail = 0] = shown;

      expect(title / section).toBeGreaterThan(1.1);
      expect(section / body).toBeGreaterThan(1.1);
      expect(body / detail).toBeGreaterThan(1.1);
    },
  );
});
