import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { TabBarLayoutContext } from '@react-navigation/bottom-tabs';
import { HeaderShownContext } from '@react-navigation/elements';
import { Button, Text } from '@shared/components';
import {
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { type ReactElement } from 'react';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { Page } from '../Page';
import {
  getStyles,
  LARGEST_TEXT,
  noop,
  setInsets,
  setTextSize,
} from '../testing';

const footer = (
  <Button
    onPress={noop}
    title="Done it"
    variant="primary"
  />
);

const renderPage = (
  wrap: (page: ReactElement) => ReactElement = (page) => page,
) =>
  render(
    wrap(
      <Page
        footer={footer}
        title="Your day"
      >
        <Text title="Inside" />
      </Page>,
    ),
  );

const setKeyboard = (height: number) => {
  jest.mocked(useReanimatedKeyboardAnimation).mockReturnValue({
    height: { value: -height },
    progress: { value: height === 0 ? 0 : 1 },
  } as ReturnType<typeof useReanimatedKeyboardAnimation>);
};

const getTop = () =>
  getStyles(({ flex, paddingTop }) => flex === 1 && paddingTop !== undefined)[0]
    ?.paddingTop;

const getFooterMove = () =>
  getStyles(({ transform }) =>
    JSON.stringify([transform]).includes('translateY'),
  ).map(({ transform }) => transform);

describe('page', () => {
  beforeEach(() => {
    setTextSize(1);
    setInsets({ bottom: 34, top: 59 });
    setKeyboard(0);
  });

  afterEach(() => {
    setInsets({ bottom: 0, top: 0 });
    setKeyboard(0);
  });

  it('shows its title as a heading, its content, and its main action', async () => {
    await renderPage();

    expect(screen.getByRole('header', { name: 'Your day' })).toBeTruthy();
    expect(screen.getByText('Inside')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Done it' })).toBeTruthy();
  });

  it.each([
    [1, 'beside the main one', 0],
    [LARGEST_TEXT, 'after the page', 1],
  ])(
    'at %s times the text, has the second action %s',
    async (size, _where, count) => {
      setTextSize(size);
      await render(
        <Page
          footer={footer}
          second={<Text title="Not now" />}
        >
          <Text title="Inside" />
        </Page>,
      );
      const [scroll] = screen.container.queryAll(
        ({ type }) => type === 'RCTScrollView',
      );

      expect(within(scroll).queryAllByText('Not now')).toHaveLength(count);
      expect(screen.getByText('Not now')).toBeTruthy();
    },
  );

  it.each([
    [1, 400, 0],
    [LARGEST_TEXT, 200, 0],
    [LARGEST_TEXT, 400, 1],
  ])(
    'at %s times the text, a footer %s high is in the page %s times',
    async (size, height, count) => {
      setTextSize(size);
      await renderPage();
      const [outside] = screen.container.queryAll(({ props }) =>
        JSON.stringify([props.style]).includes('translateY'),
      );
      await fireEvent(outside, 'layout', {
        nativeEvent: { layout: { height } },
      });
      const [scroll] = screen.container.queryAll(
        ({ type }) => type === 'RCTScrollView',
      );

      expect(within(scroll).queryAllByText('Done it')).toHaveLength(count);
      expect(screen.getByText('Done it')).toBeTruthy();
    },
  );

  it('starts below the clock', async () => {
    await renderPage();

    expect(getTop()).toBe(59);
  });

  it('leaves the space at the top to a navigation bar', async () => {
    await renderPage((page) => (
      <HeaderShownContext value>{page}</HeaderShownContext>
    ));

    expect(getTop()).toBe(0);
  });

  it('keeps the main action where it is without a keyboard', async () => {
    await renderPage();

    expect(getFooterMove()).toStrictEqual([[{ translateY: 0 }]]);
  });

  it('lifts the main action onto the keyboard, without the space below it', async () => {
    setKeyboard(300);
    await renderPage();

    expect(getFooterMove()).toStrictEqual([[{ translateY: -278 }]]);
  });

  it('counts the tab bar that the keyboard covers', async () => {
    setKeyboard(300);
    await renderPage((page) => (
      <TabBarLayoutContext value={{ height: 83, width: 375 }}>
        {page}
      </TabBarLayoutContext>
    ));

    expect(getFooterMove()).toStrictEqual([[{ translateY: -217 }]]);
  });

  it('lets a list inside do the scrolling', async () => {
    await render(
      <Page scrolls={false}>
        <Text title="Inside" />
      </Page>,
    );

    expect(
      screen.container.queryAll(({ type }) => type === 'RCTScrollView'),
    ).toHaveLength(0);
    expect(screen.getByText('Inside')).toBeTruthy();
  });
});
