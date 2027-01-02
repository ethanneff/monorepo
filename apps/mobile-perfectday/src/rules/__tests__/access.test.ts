import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { useDay } from '@/store/store';
import { at, MONDAY, startOver } from '@/testing/time';
import { canStartBlock, isPlusOn, mustPick, type PlusAnswer } from '../access';

const get = () => useDay.getState();
const answer = (
  subscription: Partial<PlusAnswer['subscription']>,
): PlusAnswer => ({
  checkedAt: at(MONDAY),
  subscription: {
    isActive: true,
    isTrial: false,
    willRenew: true,
    ...subscription,
  },
});
const now = at(MONDAY);

describe('plus', () => {
  beforeEach(() => {
    startOver();
  });

  it('is on while it is paid for, for good after one payment, and three days late', () => {
    const endsAt = at(addDays(MONDAY, 1));

    expect(isPlusOn(undefined, now)).toBe(false);
    expect(isPlusOn(answer({}), now)).toBe(true);
    expect(isPlusOn(answer({ endsAt }), at(addDays(MONDAY, 3)))).toBe(true);
    expect(isPlusOn(answer({ endsAt }), at(addDays(MONDAY, 5)))).toBe(false);
    expect(isPlusOn(answer({ isActive: false }), now)).toBe(false);
  });

  it('is needed for a second block, not for the first or another one instead', () => {
    expect(canStartBlock(get(), false)).toBe(false);
    expect(canStartBlock(get(), true)).toBe(true);

    get().actions.pauseBlock('morning', true);

    expect(canStartBlock(get(), false)).toBe(true);
  });

  it('asks which block to keep only once the store said that it ended', () => {
    get().actions.addLibraryBlock('night');

    const ended = answer({ isActive: false });

    expect(mustPick(get(), now)).toBe(false);
    expect(mustPick({ ...get(), plus: answer({}) }, now)).toBe(false);
    expect(mustPick({ ...get(), plus: ended }, now)).toBe(true);

    get().actions.keepOnly('morning');

    expect(get().blocks.night.state).toBe('paused');
    expect(mustPick({ ...get(), plus: ended }, now)).toBe(false);
  });
});
