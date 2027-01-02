import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { addDays } from '@shared/time';
import { ERRAND_DAYS } from '@/challenges/pickErrand';
import { getOpenDrafts, selectErrand, selectToday } from '../selectors';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';

describe('a challenge for the next errand', () => {
  let store = makePhone().open();

  const get = () => store.getState();
  const find = (offset = 0) => selectErrand(get(), addDays(today, offset));
  const take = (): string => {
    get().actions.takeErrand('creative-043');

    return find()?.id ?? 'missing';
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    store = makePhone().open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('stays open for a week, beside the day’s own one', () => {
    const daily = get().actions.openToday(false);

    take();

    expect(find()).toMatchObject({
      challengeId: 'creative-043',
      day: today,
      source: 'errand',
      status: 'active',
    });
    expect(find(ERRAND_DAYS - 1)).toBeDefined();
    expect(find(ERRAND_DAYS)).toBeUndefined();
    expect(selectToday(get(), today)).toBe(daily);
  });

  it('is one at a time, the same on both phones', () => {
    const id = take();

    get().actions.takeErrand('mindful-042');

    expect(find()?.challengeId).toBe('creative-043');
    expect(id).toBe(`${get().seed}-errand-${today}`);
  });

  it('is a memory of the day it was done', () => {
    const id = take();
    const day = addDays(today, 4);

    jest.setSystemTime(at(day));

    expect(get().actions.finish(id, { longer: 4 })).toBe('done');
    expect(get().entries[id]).toMatchObject({ day, status: 'done' });
    expect(selectErrand(get(), day)).toBeUndefined();
  });

  it('can be let go, and asks before a note is lost', () => {
    const id = take();

    get().actions.saveDraft(id, { note: 'A lamp like an A' });

    expect(get().actions.putBack(id)).toBe('hasDraft');
    expect(get().actions.putBack(id, { discardDraft: true })).toBe('done');
    expect(find()).toBeUndefined();

    get().actions.takeErrand('mindful-042');

    expect(find()).toBeUndefined();
  });

  it('is not called left open until its week is over', () => {
    const id = take();

    get().actions.saveDraft(id, { note: 'A lamp like an A' });

    expect(getOpenDrafts(get(), addDays(today, 3))).toStrictEqual([]);
    expect(getOpenDrafts(get(), addDays(today, ERRAND_DAYS))).toMatchObject([
      { id },
    ]);
  });

  it('refuses a challenge that does not exist', () => {
    get().actions.takeErrand('unknown');

    expect(get().entries).toStrictEqual({});
  });
});
