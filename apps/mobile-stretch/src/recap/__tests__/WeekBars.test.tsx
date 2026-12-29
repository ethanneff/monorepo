import { beforeEach, describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { getStyles, setTextSize } from '@/ui/testing';
import { type WeekDay } from '../getWeekDays';
import { WeekBars } from '../WeekBars';

const days = Array.from<unknown, WeekDay>({ length: 7 }, (_, index) => ({
  category: 'social',
  day: `2026-12-${21 + index}`,
  felt: 3,
  isDone: true,
}));

/** What seven bars and the gaps between them take at least. */
const getRoom = (): { bars: number; gap: number } => {
  const [row] = getStyles(({ columnGap }) => columnGap !== undefined);
  const columns = getStyles(({ flexBasis }) => flexBasis !== undefined);

  return { bars: columns.length, gap: Number(row.columnGap) };
};

describe('the bars of a week', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it('keep a gap, and get narrower where there is less room', async () => {
    await render(<WeekBars days={days} />);

    expect(getRoom()).toStrictEqual({ bars: 7, gap: 8 });
    expect(
      getStyles(({ flexBasis }) => flexBasis !== undefined).every(
        ({ flexShrink }) => flexShrink === 1,
      ),
    ).toBe(true);
  });

  it('draws a day without an answer as an open circle, and no bar', async () => {
    const [{ day }] = days;

    await render(<WeekBars days={[{ day, isDone: true }]} />);

    const [mark] = getStyles(({ borderWidth }) => borderWidth !== undefined);

    expect(mark.backgroundColor).toBeUndefined();
    expect(mark.height).toBe(36);
  });
});
