import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { getReported, secret } from '@shared/storage/testing';
import { makeEntry } from '@/rules/testing';
import { selectDone } from '../selectors';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';

const save = (state: unknown, version = 1): Record<string, string> => ({
  'stretch/stretch': JSON.stringify({ state, version }),
});

describe('what is saved', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('is there after a restart', () => {
    expect.assertions(3);

    const phone = makePhone();
    const { actions } = phone.open().getState();
    const entry = actions.openToday(false);

    actions.saveDraft(entry.id, { note: 'Half a thought' });

    const reopened = phone.open().getState();

    expect(reopened.entries).toStrictEqual({ [entry.id]: entry });
    expect(reopened.drafts[entry.id].note).toBe('Half a thought');
    expect(reopened.actions.openToday(false)).toStrictEqual(entry);
  });

  it('keeps one seed', () => {
    expect.assertions(2);

    const phone = makePhone();
    const store = phone.open();
    const { seed } = store.getState();

    store.getState().actions.goToStep('interests');

    expect(seed).not.toBe('');
    expect(phone.open().getState().seed).toBe(seed);
  });

  it('opens a state from version 0 and fills in what it lacked', () => {
    expect.assertions(4);

    const entry = makeEntry('2026-12-20', { note: 'Kept' });
    const phone = makePhone(
      save(
        {
          choices: { comfort: 2, exclusions: ['spending'], interests: [] },
          entries: { [entry.id]: entry },
        },
        0,
      ),
    );
    const state = phone.open().getState();

    expect(state).toMatchObject({
      changedAt: {},
      choices: { comfort: 2, exclusions: ['spending'], interests: [] },
      drafts: {},
      entries: { [entry.id]: entry },
      paces: [],
      version: 4,
    });
    expect(state.seed).not.toBe('');
    expect(phone.reports).toStrictEqual([]);

    state.actions.goToStep('interests');

    expect(phone.open().getState().entries).toStrictEqual({
      [entry.id]: entry,
    });
  });

  it('starts fresh from damaged text, keeps it, and reports none of it', () => {
    expect.assertions(5);

    const text = `{"state":{"drafts":{"a":"${secret}"`;
    const phone = makePhone({ 'stretch/stretch': text });
    const store = phone.open();

    expect(store.getState()).toMatchObject({
      drafts: {},
      onboarding: { step: 'welcome' },
    });

    store.getState().actions.goToStep('interests');

    expect(phone.files.get('stretch/stretch-damaged-1')).toBe(text);
    expect(phone.open().getState().onboarding.step).toBe('interests');
    expect(phone.reports).toHaveLength(1);
    expect(getReported(phone.reports)).not.toContain(secret);
  });

  it.each(['null', '[]', '"text"', '{"version":1}', '{"state":[]}', ''])(
    'keeps a copy of %j, which holds no state',
    (text) => {
      expect.assertions(2);

      const phone = makePhone({ 'stretch/stretch': text });

      phone.open().getState().actions.goToStep('interests');

      expect(phone.files.get('stretch/stretch-damaged-1')).toBe(text);
      expect(phone.reports).toHaveLength(1);
    },
  );

  it('never writes a second damaged text over the first', () => {
    expect.assertions(1);

    const phone = makePhone({ 'stretch/stretch': 'first' });

    phone.open().getState().actions.goToStep('interests');
    phone.files.set('stretch-1/state', 'second');
    phone.files.set('stretch-2/state', 'third');
    phone.open().getState().actions.goToStep('interests');

    expect(
      [1, 2, 3].map((copy) =>
        phone.files.get(`stretch/stretch-damaged-${copy}`),
      ),
    ).toStrictEqual(['first', 'second', 'third']);
  });

  it('drops only the damaged parts and keeps the memories around them', () => {
    expect.assertions(5);

    const good = makeEntry('2026-12-20', { note: 'Kept' });
    const saved = save({
      choices: { comfort: 9 },
      drafts: { a: 'Kept too', b: 7 },
      entries: { bad: { day: 'someday', note: secret }, [good.id]: good },
      paces: [{ day: '2026-12-01', pace: 4 }, { pace: 'fast' }],
      reminder: 'nine',
    });
    const phone = makePhone(saved);
    const store = phone.open();

    expect(store.getState()).toMatchObject({
      choices: { comfort: 1 },
      drafts: { a: { note: 'Kept too' } },
      entries: { [good.id]: good },
      paces: [{ day: '2026-12-01', pace: 4 }],
    });
    expect(Object.keys(store.getState().entries)).toStrictEqual([good.id]);
    expect(store.getState().reminder).toBeUndefined();

    store.getState().actions.goToStep('interests');

    expect(phone.files.get('stretch/stretch-damaged-1')).toBe(
      saved['stretch/stretch'],
    );
    expect(phone.reports).toHaveLength(1);
  });

  it('keeps what a newer version saved, and that it was newer', () => {
    expect.assertions(2);

    const phone = makePhone(save({ later: 'new', version: 5 }, 5));

    phone.open().getState().actions.goToStep('interests');

    expect(phone.open().getState()).toMatchObject({ later: 'new', version: 5 });
    expect(phone.files.get('stretch-1/state')).toMatch(/"version":5\}$/u);
  });

  it.each([
    ['deletedAt', 'soon'],
    ['finishedAt', 'late'],
    ['journeyId', 7],
    ['longer', 9],
    ['note', { text: secret }],
    ['photo', 7],
  ])('keeps a memory whose %s is damaged, and reports it', (field, value) => {
    expect.assertions(4);

    const entry = makeEntry('2026-12-20', { challengeId: 'mindful-001' });
    const saved = save({
      entries: { [entry.id]: { ...entry, [field]: value } },
    });
    const phone = makePhone(saved);
    const store = phone.open();
    const [memory] = selectDone(store.getState());

    expect(memory).toStrictEqual({ ...entry, [field]: undefined });
    expect(phone.reports).toHaveLength(1);
    expect(getReported(phone.reports)).not.toContain(secret);

    store.getState().actions.goToStep('interests');

    expect(phone.files.get('stretch/stretch-damaged-1')).toBe(
      saved['stretch/stretch'],
    );
  });

  it('keeps the other choices when one of them is damaged', () => {
    expect.assertions(2);

    const phone = makePhone(
      save({
        choices: { comfort: 'bold', exclusions: ['strangers'], interests: [] },
        onboarding: { finishedAt: 5, step: 'later' },
      }),
    );

    expect(phone.open().getState()).toMatchObject({
      choices: { comfort: 1, exclusions: ['strangers'] },
      onboarding: { finishedAt: 5, step: 'welcome' },
    });
    expect(phone.reports).toHaveLength(1);
  });

  it.each([{ source: 'duel' }, { status: 'paused' }])(
    'keeps an entry with %j out of view, and saves it unchanged',
    (value) => {
      expect.assertions(4);

      const entry = makeEntry('2026-12-20');
      const later = { ...entry, ...value, id: 'later', note: { rich: 'text' } };
      const phone = makePhone(
        save({ entries: { [entry.id]: entry, later } }, 3),
      );
      const store = phone.open();

      expect(Object.keys(store.getState().entries)).toStrictEqual([entry.id]);

      store.getState().actions.goToStep('interests');

      expect(phone.files.get('stretch-1/state')).toContain(
        `"later":${JSON.stringify(later)}`,
      );
      expect(phone.open().getState().hidden).toStrictEqual({ later });
      expect(phone.reports).toStrictEqual([]);
    },
  );

  it('does not write over text it could not read', () => {
    expect.assertions(4);

    const phone = makePhone(save({ drafts: { a: 'Old' } }));
    const before = phone.files.get('stretch/stretch');

    phone.failing.add('getString');

    const store = phone.open();

    store.getState().actions.goToStep('interests');

    expect(phone.files.get('stretch/stretch')).toBe(before);

    phone.failing.clear();
    store.getState().actions.goToStep('comfort');

    expect(phone.files.get('stretch/stretch-damaged-1')).toBe(before);
    expect(phone.open().getState().onboarding.step).toBe('comfort');
    expect(getReported(phone.reports)).not.toContain(secret);
  });

  it('reports a failed save once, and saves everything when it can again', () => {
    expect.assertions(3);

    const phone = makePhone();

    phone.failing.add('set');

    const { actions } = phone.open().getState();
    const entry = actions.openToday(false);

    actions.saveDraft(entry.id, { note: 'Not lost' });

    expect(phone.reports).toHaveLength(1);
    expect(phone.files.size).toBe(0);

    phone.failing.clear();
    actions.goToStep('interests');

    expect(phone.open().getState().drafts).toStrictEqual({
      [entry.id]: { note: 'Not lost' },
    });
  });
});
