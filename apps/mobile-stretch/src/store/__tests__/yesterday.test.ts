import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const phone = { store: makePhone().open() };

const actions = () => phone.store.getState().actions;

describe('yesterday’s challenge that was left open', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28') });
    phone.store = makePhone().open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('can be let go', () => {
    const { id } = actions().openToday(false);

    expect(actions().putBack(id)).toBe('missing');

    jest.setSystemTime(at('2026-12-29'));

    expect(actions().putBack(id)).toBe('done');
    expect(actions().finish(id, {})).toBe('missing');
  });

  it.each([true, false])(
    'moves a journey on once it is saved, with Oddquest+ %s',
    (isPlus) => {
      actions().startJourney('courage', isPlus);

      const old = actions().openToday(isPlus);

      jest.setSystemTime(at('2026-12-29'));

      const today = actions().openToday(isPlus);

      expect(today.challengeId).toBe(old.challengeId);

      actions().finish(old.id, {});

      const next = actions().openToday(isPlus);

      expect(next.id).toBe(today.id);
      expect(next.challengeId).not.toBe(old.challengeId);
      expect(actions().openToday(isPlus)).toStrictEqual(next);
    },
  );
});
