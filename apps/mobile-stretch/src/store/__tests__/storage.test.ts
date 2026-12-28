import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { at, getReported, makePhone, secret } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';

const save = (state: unknown, version = 1): Record<string, string> => ({
  stretch: JSON.stringify({ state, version }),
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

    actions.saveDraft(entry.id, 'Half a thought');

    const reopened = phone.open().getState();

    expect(reopened.entries).toStrictEqual({ [entry.id]: entry });
    expect(reopened.drafts).toStrictEqual({ [entry.id]: 'Half a thought' });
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
      choices: { comfort: 2, exclusions: ['spending'], interests: [] },
      drafts: {},
      entries: { [entry.id]: entry },
      paces: [],
      profileUpdatedAt: 0,
      version: 1,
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
    const phone = makePhone({ stretch: text });
    const store = phone.open();

    expect(store.getState()).toMatchObject({
      drafts: {},
      onboarding: { step: 'welcome' },
    });

    store.getState().actions.goToStep('interests');

    expect(phone.files.get('stretch-damaged-1')).toBe(text);
    expect(phone.open().getState().onboarding.step).toBe('interests');
    expect(phone.reports).toHaveLength(1);
    expect(getReported(phone.reports)).not.toContain(secret);
  });

  it.each(['null', '[]', '"text"', '{"version":1}', '{"state":[]}', ''])(
    'keeps a copy of %j, which holds no state',
    (text) => {
      expect.assertions(2);

      const phone = makePhone({ stretch: text });

      phone.open().getState().actions.goToStep('interests');

      expect(phone.files.get('stretch-damaged-1')).toBe(text);
      expect(phone.reports).toHaveLength(1);
    },
  );

  it('never writes a second damaged text over the first', () => {
    expect.assertions(1);

    const phone = makePhone({ stretch: 'first' });

    phone.open().getState().actions.goToStep('interests');
    phone.files.set('stretch', 'second');
    phone.open().getState().actions.goToStep('interests');

    expect([
      phone.files.get('stretch-damaged-1'),
      phone.files.get('stretch-damaged-2'),
    ]).toStrictEqual(['first', 'second']);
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
      drafts: { a: 'Kept too' },
      entries: { [good.id]: good },
      paces: [{ day: '2026-12-01', pace: 4 }],
    });
    expect(Object.keys(store.getState().entries)).toStrictEqual([good.id]);
    expect(store.getState().reminder).toBeUndefined();

    store.getState().actions.goToStep('interests');

    expect(phone.files.get('stretch-damaged-1')).toBe(saved.stretch);
    expect(phone.reports).toHaveLength(1);
  });

  it('keeps fields that a newer version of the app saved', () => {
    expect.assertions(1);

    const phone = makePhone(save({ later: 'new' }, 2));

    phone.open().getState().actions.goToStep('interests');

    expect(phone.files.get('stretch')).toContain('"later":"new"');
  });

  it('does not write over text it could not read', () => {
    expect.assertions(4);

    const phone = makePhone(save({ drafts: { a: 'Old' } }));
    const before = phone.files.get('stretch');

    phone.failing.add('getString');

    const store = phone.open();

    store.getState().actions.goToStep('interests');

    expect(phone.files.get('stretch')).toBe(before);

    phone.failing.clear();
    store.getState().actions.goToStep('comfort');

    expect(phone.files.get('stretch-damaged-1')).toBe(before);
    expect(phone.files.get('stretch')).toContain('"step":"comfort"');
    expect(getReported(phone.reports)).not.toContain(secret);
  });

  it('reports a failed save once, and saves everything when it can again', () => {
    expect.assertions(3);

    const phone = makePhone();

    phone.failing.add('set');

    const { actions } = phone.open().getState();
    const entry = actions.openToday(false);

    actions.saveDraft(entry.id, 'Not lost');

    expect(phone.reports).toHaveLength(1);
    expect(phone.files.size).toBe(0);

    phone.failing.clear();
    actions.goToStep('interests');

    expect(phone.open().getState().drafts).toStrictEqual({
      [entry.id]: 'Not lost',
    });
  });
});
