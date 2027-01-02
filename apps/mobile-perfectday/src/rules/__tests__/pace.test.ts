import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { useDay } from '@/store/store';
import { at, finishOn, MONDAY, startOver } from '@/testing/time';
import { isComingBack } from '../misses';
import { isPlanned } from '../pace';
import { isBlockOffered } from '../ramp';

const day = (count: number): string => addDays(MONDAY, count);
const get = () => useDay.getState();

const planned = (id: string): number[] =>
  [0, 1, 2, 3, 4, 5, 6].filter((count) =>
    isPlanned(get(), get().blocks[id], day(count)),
  );

describe('a block for certain days', () => {
  beforeEach(() => {
    startOver();
    get().actions.addLibraryBlock('weekly-home');
    get().actions.addLibraryBlock('get-stronger');
  });

  it('waits after its day until it is done, and no longer', () => {
    expect(planned('weekly-home')).toStrictEqual([5, 6]);

    finishOn([5], 'weekly-home');

    expect(planned('weekly-home')).toStrictEqual([5]);
    expect(isPlanned(get(), get().blocks['weekly-home'], day(12))).toBe(true);
  });

  it('comes twice a week when it has two days, never twice in a row', () => {
    finishOn([1], 'get-stronger');

    expect(planned('get-stronger')).toStrictEqual([0, 1, 3, 4, 5, 6]);

    finishOn([4], 'get-stronger');

    expect(planned('get-stronger')).toStrictEqual([0, 1, 3, 4]);
  });

  it('has settled after three weeks of four', () => {
    finishOn([5, 12], 'weekly-home');

    expect(get().blocks['weekly-home'].state).toBe('learning');

    finishOn([20], 'weekly-home');

    expect(get().blocks['weekly-home'].state).toBe('learned');
  });

  it('holds up no other block, and never makes a day a missed one', () => {
    finishOn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

    expect(isBlockOffered(get(), day(9))).toBe(true);

    get().actions.removeBlock('morning');

    expect(isComingBack(get(), at(day(20)))).toBe(false);
  });
});
