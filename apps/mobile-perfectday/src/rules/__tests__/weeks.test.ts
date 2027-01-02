import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { useDay } from '@/store/store';
import { finishOn, MONDAY, startOver, travel } from '@/testing/time';
import { getBlockDay, getDoneDays } from '../blocks';
import { countPoints, getLevel } from '../level';
import { countGoodWeeks, getWeek } from '../weeks';

const day = (count: number): string => addDays(MONDAY, count);
const get = () => useDay.getState();

describe('good weeks', () => {
  beforeEach(() => {
    startOver();
  });

  it('are those with five good days, one after another', () => {
    finishOn([0, 1, 2, 3, 4, 7, 9, 10, 12, 13]);

    expect(countGoodWeeks(get(), day(13))).toBe(2);
    expect(countGoodWeeks(get(), day(16))).toBe(2);
  });

  it('count this week as soon as it is good, and never hold it against anyone', () => {
    finishOn([0, 1, 2, 3]);

    expect(countGoodWeeks(get(), day(3))).toBe(0);

    finishOn([4]);

    expect(countGoodWeeks(get(), day(4))).toBe(1);

    finishOn([7]);

    expect(countGoodWeeks(get(), day(12))).toBe(1);
    expect(countGoodWeeks(get(), day(14))).toBe(0);
  });

  it('ask only for the days a block has, and count no rhythm as a return', () => {
    get().actions.setDays('morning', [0, 2, 4]);
    finishOn([0, 2, 4, 7, 9, 11, 14, 16, 18]);

    expect(countGoodWeeks(get(), day(18))).toBe(3);

    get().actions.setDays('morning', [0]);

    expect(countPoints(get())).toBe(9);
  });

  it('need three good days in the week someone began', () => {
    get().actions.forget();
    travel(day(3));
    get().actions.begin('Sunny');
    finishOn([3, 4]);

    expect(countGoodWeeks(get(), day(7))).toBe(0);
  });

  it('let someone begin in the middle of a week', () => {
    get().actions.forget();
    travel(day(3));
    get().actions.begin('Sunny');
    finishOn([3, 4, 6]);

    expect(countGoodWeeks(get(), day(7))).toBe(1);
  });

  it('show each day as good, spare, missed or still to come', () => {
    finishOn([0, 2]);

    expect(
      getWeek(get(), day(5), day(5)).map(({ kind }) => kind),
    ).toStrictEqual([
      'done',
      'skipped',
      'done',
      'skipped',
      'missed',
      'open',
      'later',
    ]);
  });
});

describe('the first day back', () => {
  beforeEach(() => {
    startOver();
  });

  it('counts twice toward the next level', () => {
    finishOn([0, 1]);

    expect(countPoints(get())).toBe(2);

    finishOn([9]);

    expect(countPoints(get())).toBe(4);
    expect(getLevel(countPoints(get())).level).toBe(2);
  });

  it('never costs a level when yesterday is ticked later', () => {
    finishOn([0, 4]);

    const before = countPoints(get());

    get().actions.tickOn(day(3), 'morning-curtains');
    get().actions.tickOn(day(3), 'morning-water');

    expect(countPoints(get())).toBeGreaterThanOrEqual(before);
  });
});

describe('ticking yesterday', () => {
  beforeEach(() => {
    startOver();
    travel(day(1));
  });

  it('makes it a good day, and can be taken back', () => {
    get().actions.tickOn(MONDAY, 'morning-curtains');
    get().actions.tickOn(MONDAY, 'morning-water');

    expect(getDoneDays(get())).toStrictEqual([MONDAY]);

    get().actions.tickOn(MONDAY, 'morning-water');

    expect(getDoneDays(get())).toStrictEqual([]);
  });

  it('leaves out steps that joined only today', () => {
    get().actions.tickOn(MONDAY, 'morning-curtains');
    get().actions.startStep('morning-teeth');
    get().actions.editStep('morning-teeth', { isCore: true });
    get().actions.tickOn(MONDAY, 'morning-water');
    get().actions.tickOn(MONDAY, 'morning-teeth');

    expect(getBlockDay(get(), 'morning', MONDAY)?.ticks).toHaveLength(2);
    expect(getDoneDays(get())).toStrictEqual([MONDAY]);
  });

  it('works for yesterday and today only', () => {
    travel(day(5));
    get().actions.tickOn(day(3), 'morning-water');
    get().actions.tickOn(day(6), 'morning-water');

    expect(get().ticks).toStrictEqual({});
  });

  it('leaves out a block that started only today', () => {
    get().actions.addLibraryBlock('night');
    get().actions.tickOn(MONDAY, 'night-teeth');

    expect(get().ticks).toStrictEqual({});
  });
});
