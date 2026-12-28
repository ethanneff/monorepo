import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { challenges } from '@/challenges/library';
import { type Challenge } from '@/challenges/types';
import { makeEntry } from '@/rules/testing';
import { getEntryText, isEasier } from '../entries';
import { selectLastSwap, selectToday } from '../selectors';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';

const find = (matches: (challenge: Challenge) => boolean): Challenge => {
  const found = challenges.find((challenge) => matches(challenge));

  if (!found) throw new Error('There is no such challenge');

  return found;
};

const hasEasier = ({ easier }: Challenge): boolean => easier !== undefined;

describe('changing a day', () => {
  let phone = makePhone();
  let store = phone.open();

  const get = () => store.getState();
  const current = () => selectToday(get(), today);
  const lastSwap = () => selectLastSwap(get(), today);

  const start = (challenge = find(hasEasier)) => {
    const { id } = challenge;

    store.setState({
      entries: {
        a: makeEntry(today, { challengeId: id, id: 'a', status: 'active' }),
      },
    });

    return challenge;
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    phone = makePhone();
    store = phone.open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('the easier version', () => {
    it('is saved with the day once someone chose it', () => {
      const { easier, text } = start();
      const { actions } = get();

      expect(getEntryText(get().entries.a)).toBe(text);

      actions.setEasier('a', true);
      store = phone.open();

      expect(getEntryText(get().entries.a)).toBe(easier?.text);

      actions.finish('a', {});

      expect(get().entries.a.easier).toBe(true);
      expect(getEntryText(get().entries.a)).toBe(easier?.text);
    });

    it('comes first for someone who prefers it, unless they chose', () => {
      const { easier } = start();
      const { actions } = get();

      actions.setPrefersEasier(true);

      expect(getEntryText(get().entries.a, get().prefersEasier)).toBe(
        easier?.text,
      );

      actions.setEasier('a', false);

      expect(isEasier(get().entries.a, true)).toBe(false);

      actions.finish('a', {});

      expect(isEasier(get().entries.a, true)).toBe(false);
    });

    it('is what someone who prefers it did, without another tap', () => {
      start();
      get().actions.setPrefersEasier(true);
      get().actions.finish('a', {});

      expect(get().entries.a.easier).toBe(true);
    });

    it('does not change what was done before it was preferred', () => {
      const { text } = start();

      get().actions.finish('a', {});
      get().actions.setPrefersEasier(true);

      expect(getEntryText(get().entries.a, true)).toBe(text);
    });

    it('is never said of a challenge without one', () => {
      const { text } = start(find((challenge) => !hasEasier(challenge)));

      get().actions.setPrefersEasier(true);
      get().actions.finish('a', {});

      expect(get().entries.a.easier).toBeUndefined();
      expect(getEntryText(get().entries.a, true)).toBe(text);
    });
  });

  describe('the rating of a memory', () => {
    beforeEach(() => {
      store.setState({
        entries: { a: makeEntry(today, { id: 'a', note: 'Kept' }) },
      });
    });

    it('can be added, then corrected', () => {
      const { actions } = get();

      expect(actions.setRating('a', 2)).toBe('done');
      expect(actions.setRating('a', 5)).toBe('done');
      expect(phone.open().getState().entries.a).toMatchObject({
        longer: 5,
        note: 'Kept',
      });
    });

    it('stays as it was when the phone can not save', () => {
      phone.failing.add('set');

      expect(get().actions.setRating('a', 2)).toBe('notSaved');
      expect(get().entries.a.longer).toBeUndefined();
    });

    it('needs a memory', () => {
      const { actions } = get();
      const { id } = actions.openToday(false);

      actions.removeEntry('a');

      expect(actions.setRating('a', 2)).toBe('missing');
      expect(actions.setRating(id, 2)).toBe('missing');
    });
  });

  it('leaves only the day and challenge of a deleted memory', () => {
    const { actions } = get();
    const { challengeId, id, source } = actions.openToday(false);

    actions.setEasier(id, true);
    actions.finish(id, { longer: 1, note: 'Private' });
    actions.removeEntry(id);

    expect(get().entries[id]).toStrictEqual({
      challengeId,
      day: today,
      deletedAt: at(today),
      id,
      source,
      status: 'done',
      updatedAt: at(today) + 2,
    });
  });

  describe('undoing a swap', () => {
    it('brings the challenge back and costs no swap', () => {
      const { actions } = get();
      const first = actions.openToday(false);

      expect(lastSwap()).toBeUndefined();

      actions.swap(first.id, false);

      expect(lastSwap()?.id).toBe(first.id);
      expect(actions.undoSwap(first.id)).toBe('done');
      expect(current()).toMatchObject({
        challengeId: first.challengeId,
        id: first.id,
        status: 'active',
      });
      expect(actions.swap(first.id, false)).toBe('done');
    });

    it('is no way to browse: the next swap gives the same other one', () => {
      const { actions } = get();
      const { id } = actions.openToday(false);

      actions.swap(id, false);

      const second = current();

      for (let count = 0; count < 5; count += 1) {
        actions.undoSwap(id);
        actions.swap(id, false);
      }

      expect(current()?.challengeId).toBe(second?.challengeId);
      expect(Object.keys(get().entries)).toHaveLength(2);
    });

    it('goes back one swap at a time', () => {
      const { actions } = get();
      const ids = [actions.openToday(true).id];

      for (let count = 0; count < 2; count += 1) {
        actions.swap(String(ids.at(-1)), true);
        jest.setSystemTime(at(today, 10 + count));
        ids.push(String(current()?.id));
      }

      expect(actions.undoSwap(ids[0])).toBe('missing');

      actions.undoSwap(ids[1]);

      expect(current()?.id).toBe(ids[1]);

      actions.undoSwap(ids[0]);

      expect(current()?.id).toBe(ids[0]);

      actions.swap(ids[0], true);

      expect(current()?.id).toBe(ids[1]);
    });

    it('gives another one when the choices no longer allow the last', () => {
      const { actions } = get();
      const { id } = actions.openToday(false);

      actions.setChoices({ comfort: 3, exclusions: [], interests: [] });
      actions.swap(id, false);
      actions.undoSwap(id);

      store.setState((state) => {
        for (const entry of Object.values(state.entries)) {
          entry.challengeId = find(({ comfort }) => comfort === 3).id;
        }
      });
      actions.setChoices({ comfort: 1, exclusions: [], interests: [] });
      actions.swap(id, false);

      expect(
        find(({ id: own }) => own === current()?.challengeId).comfort,
      ).toBe(1);
    });

    it('ends once the other one is in use, or the day is over', () => {
      const { actions } = get();
      const { id } = actions.openToday(false);

      actions.swap(id, false);
      actions.saveDraft(String(current()?.id), { longer: 3 });

      expect(lastSwap()).toBeUndefined();
      expect(actions.undoSwap(id)).toBe('missing');

      actions.discardDraft(String(current()?.id));

      expect(lastSwap()?.id).toBe(id);

      jest.setSystemTime(at('2026-12-29'));

      expect(actions.undoSwap(id)).toBe('missing');
    });
  });
});
