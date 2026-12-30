import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { CornerRings } from '../CornerRings';
import { RingMeter } from '../RingMeter';
import { StepRings } from '../StepRings';
import { getStyles, setTextSize } from '../testing';

const getMeter = (value: number) =>
  screen.getByRole('progressbar', {
    name: /^Time Expansion Meter/u,
    value: { max: 100, min: 0, now: value },
  });

describe('stepRings', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it('says which step this is', async () => {
    await render(
      <StepRings
        count={7}
        step={3}
      />,
    );

    expect(
      screen.getByRole('progressbar', {
        name: 'Step 3 of 7',
        value: { max: 7, min: 0, now: 3 },
      }),
    ).toBeTruthy();
  });

  it('has a ring for every step', async () => {
    await render(
      <StepRings
        count={7}
        step={3}
      />,
    );

    expect(
      getStyles(({ borderWidth }) => borderWidth !== undefined),
    ).toHaveLength(7);
  });
});

describe('cornerRings', () => {
  it.each([
    [400, 260],
    [170, 170 / 0.75],
    [100, undefined],
  ])('in a room of %s, the largest is %s wide', async (height, width) => {
    await render(<CornerRings />);
    await fireEvent(screen.container.queryAll(() => true)[0], 'layout', {
      nativeEvent: { layout: { height } },
    });

    expect(
      getStyles(({ borderWidth }) => borderWidth !== undefined)[0]?.width,
    ).toBe(width);
  });
});

describe('ringMeter', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setTextSize(1);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    [20, 'They flew by'],
    [29, 'They flew by'],
    [40, 'They felt a bit shorter'],
    [60, 'They felt as long as usual'],
    [80, 'They felt a bit longer'],
    [90, 'They felt much longer'],
    [100, 'They felt much longer'],
  ])('says how the days behind %s felt', async (value, words) => {
    await render(
      <RingMeter
        newDays={3}
        value={value}
      />,
    );

    expect(getMeter(value).props.accessibilityLabel).toBe(
      `Time Expansion Meter, last 7 days. Something new on 3 days. ${words}.`,
    );
    expect(
      screen.getByText(words, { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByText(String(value))).toBeTruthy();
  });

  it('speaks of one day as one', async () => {
    await render(
      <RingMeter
        newDays={1}
        value={80}
      />,
    );

    expect(getMeter(80).props.accessibilityLabel).toContain(
      'Something new on 1 day. It felt a bit longer.',
    );
  });

  it.each([
    [0, 'Do a challenge to start it'],
    [2, 'Say how a day felt to start it'],
  ])(
    'shows no number without an answer, after %s days',
    async (days, words) => {
      await render(<RingMeter newDays={days} />);

      const ring = screen.getByRole('progressbar');

      expect(ring.props.accessibilityLabel).toContain(words);
      expect(ring.props.accessibilityValue).toBeUndefined();
      expect(screen.queryByText('0')).toBeNull();
    },
  );
});
