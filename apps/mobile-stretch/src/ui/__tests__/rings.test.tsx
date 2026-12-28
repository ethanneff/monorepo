import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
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

describe('ringMeter', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setTextSize(1);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    [0, 'Finish a challenge to start it'],
    [1, 'This week went by quickly'],
    [39, 'This week went by quickly'],
    [40, 'This week is opening up'],
    [69, 'This week is opening up'],
    [70, 'This week felt wide open'],
    [100, 'This week felt wide open'],
  ])('puts %s into words', async (value, words) => {
    await render(<RingMeter value={value} />);

    expect(getMeter(value).props.accessibilityLabel).toBe(
      `Time Expansion Meter. ${words}`,
    );
    expect(
      screen.getByText(words, { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByText(String(value))).toBeTruthy();
  });

  it('grows from where it was', async () => {
    await render(
      <RingMeter
        previous={40}
        value={60}
      />,
    );

    expect(getMeter(40)).toBeTruthy();
    expect(screen.getByText('60')).toBeTruthy();

    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(getMeter(60)).toBeTruthy();
  });
});
