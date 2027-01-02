import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { useDay } from '@/store/store';
import { at, finishOn, MONDAY, startOver, travel } from '@/testing/time';
import { canAdd } from '../ramp';
import { getReviewWeek, getWeekReview } from '../review';

const day = (count: number): string => addDays(MONDAY, count);
const get = () => useDay.getState();

describe('the weekly review', () => {
  beforeEach(() => {
    startOver();
  });

  it('opens on Sunday at 5 pm and waits until Wednesday', () => {
    finishOn([0]);

    const week = (count: number, hour = 8) =>
      getReviewWeek(get(), at(day(count), hour));

    expect([week(6, 16), week(10)]).toStrictEqual([undefined, undefined]);
    expect([week(6, 17), week(7, 1), week(9, 23)]).toStrictEqual([
      MONDAY,
      MONDAY,
      MONDAY,
    ]);

    get().actions.finishReview(MONDAY);

    expect(week(7)).toBeUndefined();
  });

  it('waits until there are five days to look at', () => {
    get().actions.forget();
    travel(day(3));
    get().actions.begin('Sunny');
    finishOn([3, 7]);

    expect(getReviewWeek(get(), at(day(6), 18))).toBeUndefined();
    expect(getReviewWeek(get(), at(day(13), 18))).toBe(day(7));
  });

  it('offers the next step to a block that runs well, once a week', () => {
    finishOn([0, 1, 2, 3, 4]);

    const [review] = getWeekReview(get(), MONDAY, day(6));

    expect(review).toMatchObject({
      changes: [{ choice: 'add_step', step: { id: 'morning-teeth' } }],
      days: 7,
      done: 5,
      kind: 'well',
    });

    travel(day(6), 18);
    get().actions.choose(MONDAY, {
      blockId: 'morning',
      choice: 'add_step',
      stepId: 'morning-teeth',
    });

    expect(get().steps['morning-teeth'].state).toBe('active');
    expect(getWeekReview(get(), MONDAY, day(6))[0].changes).toStrictEqual([]);
    expect(canAdd(get().addedOn, day(6))).toBe(false);
    expect(canAdd(get().addedOn, day(7))).toBe(true);
  });

  it('finds the step where someone stops', () => {
    get().actions.startStep('morning-teeth');

    for (const count of [0, 1, 2, 3, 4, 5]) {
      travel(day(count));
      get().actions.tick('morning-curtains');
      get().actions.tick('morning-water');
    }

    const [review] = getWeekReview(get(), MONDAY, day(6));

    expect(review).toMatchObject({
      kind: 'look',
      stop: { id: 'morning-teeth' },
    });
    expect(review.changes.map(({ choice }) => choice)).toStrictEqual([
      'move_step_first',
      'remove_step',
      'change_start',
    ]);
  });

  it('suggests an easier start for a block that is rarely begun', () => {
    get().actions.startStep('morning-teeth');
    finishOn([0, 3]);

    const [review] = getWeekReview(get(), MONDAY, day(6));

    expect(review.kind).toBe('look');
    expect(review.changes.map(({ choice }) => choice)).toStrictEqual([
      'change_start',
      'core_only',
    ]);
  });

  it('counts a weekly block by the week, whichever day it was', () => {
    get().actions.addLibraryBlock('weekly-home');
    finishOn([6], 'weekly-home');

    expect(
      getWeekReview(get(), MONDAY, day(6)).find(
        ({ block }) => block.id === 'weekly-home',
      ),
    ).toMatchObject({ days: 1, done: 1, kind: 'well' });
  });

  it('suggests something for three blocks at most, and hides no weak one', () => {
    for (const name of ['A', 'B', 'C', 'D']) {
      get().actions.addOwnBlock({ name, steps: ['One'] });
    }

    const reviews = getWeekReview(get(), MONDAY, day(6));

    expect(reviews).toHaveLength(5);
    expect(reviews.filter(({ kind }) => kind === 'look')).toHaveLength(5);
    expect(reviews.filter(({ changes }) => changes.length > 0)).toHaveLength(3);
  });
});
