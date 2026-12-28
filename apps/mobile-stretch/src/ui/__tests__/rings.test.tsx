import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { RingMeter } from '../RingMeter';
import { StepRings } from '../StepRings';
import { getStyles, setTextSize } from '../testing';

const getMeter = (value: number) =>
  screen.getByRole('progressbar', {
    name: /^Time Expansion Meter/u,
    value: { max: 100, min: 0, now: value },
  });

const drawMoving = (hasArrived: boolean) => (
  <RingMeter
    hasArrived={hasArrived}
    newDays={3}
    previous={40}
    value={60}
  />
);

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
    [40, 'They felt a bit shorter than usual'],
    [60, 'They felt as long as usual'],
    [80, 'They felt a bit longer than usual'],
    [90, 'They felt much longer than usual'],
    [100, 'They felt much longer than usual'],
  ])('says how the days behind %s felt', async (value, words) => {
    await render(
      <RingMeter
        newDays={3}
        value={value}
      />,
    );

    expect(getMeter(value).props.accessibilityLabel).toBe(
      `Time Expansion Meter, last 7 days. 3 days with something new. ${words}.`,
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
      '1 day with something new. It felt a bit longer than usual.',
    );
  });

  it.each([
    [0, 'Finish a challenge to start it'],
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

  it.each([
    [40, 60, 'Up 20 with this day'],
    [60, 40, 'Down 20 with this day'],
    [60, 60, 'This day kept it where it was'],
  ])('says how it went from %s to %s', async (previous, value, words) => {
    await render(
      <RingMeter
        newDays={3}
        previous={previous}
        value={value}
      />,
    );

    expect(getMeter(value).props.accessibilityLabel).toContain(words);
    expect(
      screen.getByText(words, { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it('moves from where it was, with its number, once the screen is there', async () => {
    await render(drawMoving(false));

    expect(getMeter(40)).toBeTruthy();
    expect(screen.getByText('40')).toBeTruthy();

    await screen.rerender(drawMoving(true));

    expect(getMeter(60)).toBeTruthy();
    expect(screen.getByText('60')).toBeTruthy();
  });
});
