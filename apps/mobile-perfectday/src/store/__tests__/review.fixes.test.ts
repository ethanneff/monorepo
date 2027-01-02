import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { getBlockDay, getDoneDays } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { isBlockOffered } from '@/rules/ramp';
import { getReviewWeek, getWeekReview } from '@/rules/review';
import { useDay } from '@/store/store';
import { at, finishOn, MONDAY, startOver, travel } from '@/testing/time';
import { openSaved, toSaved } from '../saved';

const day = (count: number): string => addDays(MONDAY, count);
const get = () => useDay.getState();

describe('rows that are no longer there', () => {
  beforeEach(() => {
    startOver();
  });

  it('can’t be changed once another phone removed them', () => {
    const { actions } = get();

    actions.removeStep('morning-water');
    actions.editStep('morning-water', { isCore: true, name: 'X', why: 'Y' });
    actions.removeBlock('morning');
    actions.editBlock('morning', { name: 'X', why: 'Y' });
    actions.pauseBlock('morning', false);

    expect(get().blocks.morning).toMatchObject({ state: 'removed' });
    expect(JSON.stringify(get())).not.toMatch(/"[XY]"/u);
  });

  it('are left out when what belongs to them was damaged', () => {
    get().actions.tick('morning-water');

    const saved = toSaved(get());
    const steps = Object.fromEntries(
      Object.entries(saved.steps).filter(([id]) => id !== 'morning-water'),
    );
    const { state } = openSaved({ state: { ...saved, steps }, version: 1 });

    expect(Object.keys(state.ticks)).toStrictEqual([
      `${MONDAY} morning-curtains`,
    ]);
    expect(Object.keys(state.unsent)).not.toContain('steps/morning-water');
    expect(Object.keys(state.unsent)).not.toContain(
      `ticks/${MONDAY} morning-water`,
    );
  });
});

describe('the first visit', () => {
  it('can’t begin again over what is there', () => {
    startOver();
    get().actions.editBlock('morning', { why: 'Calm' });
    get().actions.begin('Other');

    expect(get().profiles.me.petName).toBe('Sunny');
    expect(get().blocks.morning.why).toBe('Calm');
  });
});

describe('today', () => {
  beforeEach(() => {
    startOver();
    get().actions.startStep('morning-teeth');
    get().actions.tick('morning-curtains');
  });

  it('can still be finished after a step that was open is taken out', () => {
    get().actions.removeStep('morning-water');

    expect(getDoneDays(get())).toStrictEqual([MONDAY]);
  });

  it('can still be finished after a step is no longer needed', () => {
    get().actions.editStep('morning-water', { isCore: false });

    expect(getBlockDay(get(), 'morning', MONDAY)?.isDone).toBe(true);
  });
});

describe('one addition a week', () => {
  beforeEach(() => {
    startOver();
  });

  it('counts a new block too', () => {
    finishOn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

    expect(isBlockOffered(get(), day(9))).toBe(true);

    get().actions.addLibraryBlock('night');
    finishOn([10, 11, 12, 13]);
    travel(day(13), 18);

    const offers = getWeekReview(get(), day(7), day(13)).flatMap(
      ({ changes }) => changes.map(({ choice }) => choice),
    );

    expect(offers).not.toContain('add_step');
  });

  it('makes a new block wait when a step joined this week', () => {
    finishOn([0, 1, 2, 3, 4, 5, 6, 7]);
    get().actions.addOwnStep('morning', { name: 'Sing' });
    finishOn([8, 9]);

    expect(isBlockOffered(get(), day(9))).toBe(false);
    expect(isBlockOffered(get(), day(14))).toBe(true);
  });
});

describe('a block that was paused', () => {
  beforeEach(() => {
    startOver();
  });

  it('stays learned, however long it was away', () => {
    finishOn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    get().actions.pauseBlock('morning', true);
    travel(day(40));
    get().actions.pauseBlock('morning', false);

    expect(get().blocks.morning.state).toBe('learned');
  });

  it('waits when three others are being learned', () => {
    get().actions.pauseBlock('morning', true);

    for (const name of ['A', 'B', 'C']) {
      get().actions.addOwnBlock({ name, steps: ['One'] });
    }

    expect(get().actions.pauseBlock('morning', false)).toBe('full');
    expect(get().blocks.morning.state).toBe('paused');
  });
});

describe('a review', () => {
  beforeEach(() => {
    startOver();
  });

  it('never lists a week in which nothing was begun', () => {
    finishOn([0]);

    expect(getReviewWeek(get(), at(day(21)))).toBeUndefined();
    expect(getReviewWeek(get(), at(day(7)))).toBe(MONDAY);
  });

  it('sets the usual time for a block that had no reminder', () => {
    get().actions.choose(MONDAY, {
      blockId: 'morning',
      choice: 'change_start',
    });

    expect(get().blocks.morning.remindAt).toStrictEqual({
      hour: 7,
      minute: 30,
    });

    get().actions.choose(MONDAY, {
      blockId: 'morning',
      choice: 'change_start',
    });

    expect(get().blocks.morning.remindAt).toStrictEqual({ hour: 7, minute: 0 });
  });
});

describe('a step nobody touched', () => {
  it('has an older time than any tick, in every time zone', () => {
    startOver();
    get().actions.tick('morning-water');

    const open = get().ticks[`${MONDAY} morning-curtains`].updatedAt;

    // The first place on Earth where this day begins is 14 hours ahead.
    expect(open).toBe(Date.parse(MONDAY) - 14 * 60 * 60 * 1000);
    expect(getAppDay(at(MONDAY))).toBe(MONDAY);
  });
});
