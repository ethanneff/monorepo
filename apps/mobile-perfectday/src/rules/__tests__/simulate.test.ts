import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { useDay } from '@/store/store';
import { at, MONDAY, startOver, travel } from '@/testing/time';
import { getBlocks, getDoneDays, getSteps } from '../blocks';
import { getDueBlock } from '../due';
import { getLevel } from '../level';
import { getBlocksLeft, isBlockOffered } from '../ramp';
import { getReviewWeek, getWeekReview } from '../review';

const get = () => useDay.getState();

/** The same numbers each time, so a failure can be repeated. */
const makeChance = (start: number) => {
  let seed = start;

  return (share: number): boolean => {
    seed = (seed * 48_271) % 2_147_483_647;

    return seed / 2_147_483_647 < share;
  };
};

const DAYS = 60;

const countSteps = (): number =>
  getBlocks(get()).flatMap(({ id }) => getSteps(get(), id)).length;

/** Says yes to the first thing each block's review offers. */
const review = (day: string): void => {
  const week = getReviewWeek(get(), at(day, 21));

  if (week === undefined) {
    return;
  }

  const offers = getWeekReview(get(), week, day).flatMap(({ block, changes }) =>
    changes.slice(0, 1).map(({ choice, step }) => ({
      blockId: block.id,
      choice,
      stepId: step?.id,
    })),
  );

  for (const offer of offers) {
    get().actions.choose(week, offer);
  }

  get().actions.finishReview(week);
};

const takeNextBlock = (day: string): void => {
  const next = getBlocksLeft(get()).at(0);

  if (next && isBlockOffered(get(), day)) {
    get().actions.addLibraryBlock(next.id);
  }
};

/** Someone who says yes to all that is offered, and does a share of it. */
const live = (effort: number) => {
  const chance = makeChance(Math.round(effort * 1000) + 1);
  const added: number[] = [];
  const levels: number[] = [];

  startOver();

  for (let index = 0; index < DAYS; index += 1) {
    const day = addDays(MONDAY, index);

    for (const hour of [8, 21]) {
      travel(day, hour);

      const due = getDueBlock(get(), at(day, hour));

      if (due && chance(effort)) {
        get().actions.tickAll(due.id);
      }
    }

    const before = countSteps();

    review(day);

    const middle = countSteps();

    takeNextBlock(day);
    // A new block brings two steps, and is one new thing.
    added.push(middle - before + Number(countSteps() > middle));
    levels.push(getLevel(getDoneDays(get()).length).level);
  }

  const weeks = Array.from({ length: Math.ceil(DAYS / 7) }, (_, week) =>
    added
      .slice(week * 7, week * 7 + 7)
      .filter((count) => count > 0)
      .reduce((sum, count) => sum + count, 0),
  );

  return { levels, steps: countSteps(), weeks };
};

describe('sixty days', () => {
  it.each([0.95, 0.6, 0.2])(
    'never add more than one step a week, or cost a level, at an effort of %f',
    (effort) => {
      const { levels, weeks } = live(effort);

      expect(Math.max(...weeks)).toBeLessThanOrEqual(1);
      expect(levels).toStrictEqual([...levels].sort((a, b) => a - b));
    },
  );

  it('bring someone who keeps going to a few blocks, not to all of them', () => {
    const { levels, steps } = live(0.95);

    expect(steps).toBe(13);
    expect(getBlocks(get()).map(({ id }) => id)).toStrictEqual([
      'morning',
      'eat-well',
      'night',
      'wind-down',
    ]);
    expect(levels.at(-1)).toBeGreaterThanOrEqual(6);
  });
});
