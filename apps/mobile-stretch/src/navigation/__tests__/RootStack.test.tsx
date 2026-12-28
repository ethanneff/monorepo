import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { LARGEST_TEXT, setTextSize } from '@/ui/testing';
import { RootStack } from '../RootStack';

type Properties = Parameters<typeof RootStack>[0];

const seen = { options: {} as object };

const Navigator = (({ screenOptions }: { screenOptions: object }) => {
  seen.options = screenOptions;

  return null;
}) as unknown as Properties['Navigator'];

const open = async () => {
  await render(<RootStack Navigator={Navigator} />);
  await act(async () => {
    await Promise.resolve();
  });

  return seen.options;
};

describe('rootStack', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    [false, 'default'],
    [true, 'fade'],
  ])('with less motion %s, a screen comes in as %s', async (isLess, way) => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(isLess);

    await expect(open()).resolves.toMatchObject({ animation: way });
  });

  it('sets the title of the bar in the heading type, and lets it grow', async () => {
    await expect(open()).resolves.toMatchObject({
      headerTitleStyle: { fontFamily: 'Syne', fontSize: 17 },
    });

    setTextSize(LARGEST_TEXT);

    await expect(open()).resolves.toMatchObject({
      headerTitleStyle: { fontSize: expect.closeTo(17 * 1.4) },
    });

    // Android multiplies it by the person's text size.
    jest.replaceProperty(Platform, 'OS', 'android');

    await expect(open()).resolves.toMatchObject({
      headerTitleStyle: { fontSize: expect.closeTo((17 * 1.4) / LARGEST_TEXT) },
    });
  });
});
