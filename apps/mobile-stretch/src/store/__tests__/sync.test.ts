import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { type Entry } from '@/types';
import { at, makePhone } from '../testing';
import { type Profile } from '../types';

const today = '2026-12-28';

const profile: Profile = {
  choices: { comfort: 3, exclusions: ['spending'], interests: ['social'] },
  paces: [{ day: '2026-12-01', pace: 5 }],
  prefersEasier: true,
  reminder: { hour: 7, minute: 30 },
  seed: 'theirs',
  updatedAt: at(today, 12),
};

const make = (id: string, updatedAt: number, note: string): Entry =>
  makeEntry(today, { id, note, updatedAt });

describe('changes and other phones', () => {
  let phone = makePhone();
  let store = phone.open();

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    phone = makePhone();
    store = phone.open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('gives every change to an entry a later time, whatever the clock says', () => {
    expect.assertions(3);

    const { actions } = store.getState();
    const { id } = actions.openToday(true);
    const getTime = (entryId: string) =>
      store.getState().entries[entryId].updatedAt;

    actions.finish(id, { note: 'Mine' });

    const finished = getTime(id);

    jest.setSystemTime(at('2026-12-27', 23));
    actions.removeEntry(id);

    expect(finished).toBe(at(today));
    expect(getTime(id)).toBe(finished + 1);

    jest.setSystemTime(at(today));

    const first = actions.startFirst('mindful-001');

    jest.setSystemTime(at('2026-12-20'));
    actions.startFirst('mindful-002');

    expect(getTime(first.id)).toBe(at(today) + 1);
  });

  it('is the same entry on two phones of one person, until one uses it', () => {
    expect.assertions(3);

    const saved = { 'stretch/stretch': '{"state":{"seed":"one"}}' };
    const first = makePhone(saved).open().getState().actions;
    const second = makePhone(saved).open().getState().actions;
    const { id } = first.openToday(true);

    expect(second.openToday(true)).toStrictEqual(first.openToday(true));

    first.swap(id, true);
    second.swap(id, true);

    expect(second.openToday(true)).toStrictEqual(first.openToday(true));
    expect(first.openToday(true).id).not.toBe(id);
  });

  it('keeps a note finished after the clock went back', () => {
    expect.assertions(1);

    const { actions } = store.getState();
    const open = actions.openToday(true);

    jest.setSystemTime(at(today, 1));
    actions.finish(open.id, { note: 'Mine' });
    actions.mergeRemote({ entries: [open] });

    expect(store.getState().entries[open.id]).toMatchObject({
      note: 'Mine',
      status: 'done',
    });
  });

  it('takes the newest of each entry, and adds what is missing', () => {
    expect.assertions(1);

    store.setState({
      entries: {
        newer: make('newer', 5, 'Here'),
        older: make('older', 5, 'Here'),
        same: make('same', 5, 'Here'),
      },
    });
    store.getState().actions.mergeRemote({
      entries: [
        make('newer', 4, 'There'),
        make('older', 6, 'There'),
        make('same', 5, 'There'),
        make('missing', 1, 'There'),
      ],
    });

    expect(phone.open().getState().entries).toStrictEqual({
      missing: make('missing', 1, 'There'),
      newer: make('newer', 5, 'Here'),
      older: make('older', 6, 'There'),
      same: make('same', 5, 'There'),
    });
  });

  it('never touches photos or drafts', () => {
    expect.assertions(2);

    const mine = makeEntry(today, { id: 'a', photo: 'a.png' });
    const drafts = { a: { note: 'Still writing' } };

    store.setState({ drafts, entries: { a: mine } });
    store.getState().actions.mergeRemote({
      entries: [
        makeEntry(today, { id: 'a', note: 'There', updatedAt: 9 }),
        makeEntry(today, { id: 'b', photo: 'b.png' }),
      ],
    });

    const { entries } = store.getState();

    expect(store.getState().drafts).toStrictEqual(drafts);
    expect([entries.a, entries.b.photo]).toStrictEqual([
      // The account does not know of the photo yet, so this is sent.
      { ...mine, note: 'There', updatedAt: 10 },
      undefined,
    ]);
  });

  it('puts what this version does not know out of view', () => {
    expect.assertions(3);

    const known = makeEntry(today, { id: 'a' });
    const later = { ...known, status: 'paused', updatedAt: 2 };
    const merge = (entry: unknown) => {
      store.getState().actions.mergeRemote({ entries: [entry as Entry] });
    };

    store.setState({ entries: { a: known } });
    merge(later);

    expect(store.getState()).toMatchObject({
      entries: {},
      hidden: { a: later },
    });

    merge({ ...known, updatedAt: 1 });

    expect(store.getState().entries).toStrictEqual({});

    merge({ ...known, updatedAt: 3 });

    expect(store.getState()).toMatchObject({
      entries: { a: { updatedAt: 3 } },
      hidden: {},
    });
  });

  it('takes a profile only when it is newer', () => {
    expect.assertions(3);

    const { actions } = store.getState();
    const { updatedAt, ...parts } = profile;

    actions.setReminder({ hour: 9, minute: 0 });
    actions.mergeRemote({ entries: [], profile: { ...profile, updatedAt: 1 } });

    expect(store.getState().reminder).toStrictEqual({ hour: 9, minute: 0 });

    actions.mergeRemote({ entries: [], profile });

    expect(store.getState()).toMatchObject({
      ...parts,
      profileUpdatedAt: updatedAt,
    });

    actions.mergeRemote({
      entries: [],
      profile: { ...profile, reminder: undefined, updatedAt: updatedAt + 1 },
    });

    expect(store.getState().reminder).toBeUndefined();
  });
});
