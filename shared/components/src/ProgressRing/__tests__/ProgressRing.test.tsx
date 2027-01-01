import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import {
  AccessibilityInfo,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { Text } from '../../Text/Text';
import { ProgressRing } from '../ProgressRing';

const setReducedMotion = (isReduced: boolean) => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(isReduced);
};

/** How far the right and left halves are turned, in degrees. */
const getTurns = () =>
  screen.container
    .queryAll(() => true)
    .flatMap(({ props }) => {
      const style = StyleSheet.flatten(props.style as StyleProp<ViewStyle>);
      return (style?.transform ?? []) as { rotate: string }[];
    })
    .map(({ rotate }) => Math.round(Number(rotate.replace('deg', ''))));

const advance = async (duration: number) => {
  await act(() => {
    jest.advanceTimersByTime(duration);
  });
};

const renderRing = async (value: number) => {
  const view = await render(
    <ProgressRing
      accessibilityLabel="Time Expansion Meter"
      value={value}
    />,
  );
  return {
    change: async (next: number) => {
      await view.rerender(
        <ProgressRing
          accessibilityLabel="Time Expansion Meter"
          value={next}
        />,
      );
    },
    unmount: view.unmount,
  };
};

describe('progressRing', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setReducedMotion(false);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it.each([
    [0, 0],
    [0.426, 43],
    [1, 100],
    [-1, 0],
    [2, 100],
  ])('reads %s as %s percent', async (value, now) => {
    await renderRing(value);

    expect(
      screen.getByRole('progressbar', {
        name: 'Time Expansion Meter',
        value: { max: 100, min: 0, now },
      }),
    ).toBeTruthy();
  });

  it.each([
    [0, [-180, 0]],
    [0.25, [-90, 0]],
    [0.5, [0, 0]],
    [0.75, [0, 90]],
    [1, [0, 180]],
  ])('draws %s of the ring', async (value, turns) => {
    await renderRing(value);

    expect(getTurns()).toStrictEqual(turns);
  });

  it('reads no percent while there is nothing to measure', async () => {
    await render(<ProgressRing accessibilityLabel="Time Expansion Meter" />);

    expect(
      screen.getByRole('progressbar').props.accessibilityValue,
    ).toBeUndefined();
    expect(getTurns()).toStrictEqual([-180, 0]);
  });

  it('is done moving after 400 ms', async () => {
    const { change } = await renderRing(0);
    await change(0.5);
    await advance(400);

    expect(getTurns()).toStrictEqual([0, 0]);
  });

  it('moves to a new value over time', async () => {
    const { change } = await renderRing(0);
    await change(0.5);
    await advance(100);
    const [right = 0] = getTurns();

    expect(right).toBeGreaterThan(-180);
    expect(right).toBeLessThan(0);

    await advance(2000);

    expect(getTurns()).toStrictEqual([0, 0]);
  });

  it('stops moving when it goes away', async () => {
    const { change, unmount } = await renderRing(0);
    await change(0.5);
    await advance(100);
    const drawFrame = jest.spyOn(globalThis, 'requestAnimationFrame');
    await advance(100);

    expect(drawFrame).toHaveBeenCalledWith(expect.any(Function));

    await unmount();
    drawFrame.mockClear();
    await advance(100);

    expect(drawFrame).not.toHaveBeenCalled();
  });

  it('shows a new value at once when the phone asks for less motion', async () => {
    setReducedMotion(true);
    const { change } = await renderRing(0);
    await change(0.5);

    expect(getTurns()).toStrictEqual([0, 0]);
  });

  it('shows what is inside it', async () => {
    await render(
      <ProgressRing
        accessibilityLabel="Level 2"
        value={0.5}
      >
        <Text title="2" />
      </ProgressRing>,
    );

    expect(screen.getByText('2')).toBeTruthy();
  });
});
