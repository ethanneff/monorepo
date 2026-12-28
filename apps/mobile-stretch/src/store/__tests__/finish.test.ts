import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';
import { getPoints } from '@/rules/points';
import { findEntry } from '../entries';
import { getPhotoUri } from '../photos';
import { at, clearPhotos, getReported, makePhone, secret } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';
const taken = 'file:///phone/cache/taken.png';
const photos = new Directory(Paths.document, 'photos');

const resetPhone = (): void => {
  clearPhotos();
  new File(taken).writeSync('picture');
};

describe('a finished challenge', () => {
  let phone = makePhone();
  let store = phone.open();
  let id = '';

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    resetPhone();
    phone = makePhone();
    store = phone.open();
    ({ id } = store.getState().actions.openToday(false));
    jest.setSystemTime(at(today, 10));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps the answer, the note, and the photo by its name alone', () => {
    expect.assertions(4);

    const result = store
      .getState()
      .actions.finish(id, { longer: 4, note: 'Good', photo: taken });
    const entry = findEntry(phone.open().getState(), id);

    expect(result).toBe('done');
    expect(entry).toMatchObject({
      day: today,
      finishedAt: at(today, 10),
      longer: 4,
      note: 'Good',
      status: 'done',
      updatedAt: at(today, 10),
    });
    expect(entry?.photo).toMatch(/^[\w\-]+\.png$/v);
    expect(new File(getPhotoUri(String(entry?.photo))).textSync()).toBe(
      'picture',
    );
  });

  it('changes nothing the second time', () => {
    expect.assertions(4);

    const { actions } = store.getState();

    actions.finish(id, { longer: 4, photo: taken });

    const { entries } = store.getState();

    jest.setSystemTime(at(today, 11));

    expect(actions.finish(id, { longer: 1, note: 'x', photo: taken })).toBe(
      'done',
    );
    expect(store.getState().entries).toBe(entries);
    expect(photos.list()).toHaveLength(1);
    expect(
      Object.values(entries).reduce((sum, entry) => sum + getPoints(entry), 0),
    ).toBe(20);
  });

  it('stays open with its draft when the photo cannot be copied', () => {
    expect.assertions(4);

    const { actions } = store.getState();

    actions.saveDraft(id, 'Still here');

    expect(actions.finish(id, { photo: `file:///gone/${secret}.png` })).toBe(
      'photoFailed',
    );
    expect(store.getState()).toMatchObject({
      drafts: { [id]: 'Still here' },
      entries: { [id]: { status: 'active' } },
    });
    expect(phone.reports).toHaveLength(1);
    expect(getReported(phone.reports)).not.toContain(secret);
  });

  it('keeps the note it was given as a draft when the photo fails', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.saveDraft(id, 'Old');
    actions.finish(id, { note: 'New', photo: 'file:///gone/a.png' });

    expect(phone.open().getState().drafts).toStrictEqual({ [id]: 'New' });

    actions.finish(id, {});

    expect(store.getState().entries[id].note).toBe('New');
  });

  it('says when it was not saved, stays open, and can be tried again', () => {
    expect.assertions(5);

    const { actions } = store.getState();
    const answer = { longer: 4, note: 'Only here', photo: taken } as const;

    actions.startJourney('courage', false);
    phone.failing.add('set');

    const { entries, journey } = store.getState();

    expect(actions.finish(id, answer)).toBe('notSaved');
    expect(store.getState()).toMatchObject({
      drafts: { [id]: 'Only here' },
      entries,
      journey,
    });
    expect(photos.list()).toStrictEqual([]);

    phone.failing.clear();

    expect([actions.finish(id, answer), photos.list().length]).toStrictEqual([
      'done',
      1,
    ]);
    expect(phone.open().getState()).toMatchObject({
      drafts: {},
      entries: { [id]: { longer: 4, note: 'Only here', status: 'done' } },
    });
  });

  it('keeps the photo of a memory whose deletion was not saved', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.finish(id, { photo: taken });
    phone.failing.add('set');
    actions.removeEntry(id);

    expect(photos.list()).toHaveLength(1);

    phone.failing.clear();
    actions.goToStep('interests');
    phone.open();

    expect(photos.list()).toStrictEqual([]);
  });

  it('uses the draft unless another note is given, then clears it', () => {
    expect.assertions(3);

    const { actions } = store.getState();

    actions.saveDraft(id, 'Drafted');
    actions.finish(id, {});

    expect(store.getState().entries[id].note).toBe('Drafted');
    expect(store.getState().drafts).toStrictEqual({});

    actions.saveDraft(id, 'Too late');

    expect(store.getState().drafts).toStrictEqual({});
  });

  it('has no note when the person emptied it', () => {
    expect.assertions(1);

    const { actions } = store.getState();

    actions.saveDraft(id, 'Drafted');
    actions.finish(id, { note: ' ' });

    expect(store.getState().entries[id].note).toBeUndefined();
  });

  it('says when there is nothing to finish', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.swap(id, false);

    expect(actions.finish(id, {})).toBe('missing');
    expect(actions.finish('unknown', {})).toBe('missing');
  });

  it('keeps the day it was given when finished after midnight', () => {
    expect.assertions(1);

    jest.setSystemTime(at('2026-12-29', 1));
    store.getState().actions.finish(id, {});

    expect(store.getState().entries[id].day).toBe(today);
  });

  it('loses its note and photo when deleted, and is not replaced', () => {
    expect.assertions(5);

    const { actions } = store.getState();

    actions.finish(id, { longer: 4, note: 'Good', photo: taken });
    jest.setSystemTime(at(today, 11));
    actions.removeEntry(id);

    const entry = findEntry(store.getState(), id);

    expect(entry).toMatchObject({
      deletedAt: at(today, 11),
      updatedAt: at(today, 11),
    });
    expect([entry?.note, entry?.photo]).toStrictEqual([undefined, undefined]);
    expect(phone.files.values().toArray().join(' ')).not.toContain('Good');
    expect(photos.list()).toStrictEqual([]);
    expect(actions.openToday(false).id).toBe(id);
  });
});

describe('removeAll', () => {
  beforeEach(() => {
    resetPhone();
  });

  it('deletes memories, photos, drafts, and damaged copies', () => {
    expect.assertions(5);

    const phone = makePhone({ 'stretch/stretch': 'damaged' });
    const store = phone.open();
    const { actions, seed } = store.getState();

    actions.finish(actions.openToday(true).id, { note: 'One', photo: taken });
    actions.startExtra('mindful-001', true);

    for (const id of Object.keys(store.getState().entries)) {
      actions.saveDraft(id, 'Two');
    }

    expect(actions.removeAll()).toBe('done');
    expect(store.getState()).toMatchObject({
      drafts: {},
      entries: {},
      onboarding: { step: 'welcome' },
    });
    expect(store.getState().seed).not.toBe(seed);
    expect(photos.exists).toBe(false);
    expect(phone.files.values().toArray().join(' ')).not.toMatch(
      /One|Two|damaged/v,
    );
  });

  it('does not bring damaged text back', () => {
    expect.assertions(2);

    const phone = makePhone({ 'stretch/stretch': 'damaged' });
    const store = phone.open();

    expect(store.getState().actions.removeAll()).toBe('done');
    expect(phone.files.keys().toArray()).not.toContain(
      'stretch/stretch-damaged-1',
    );
  });

  it('says when something could not be deleted', () => {
    expect.assertions(2);

    const phone = makePhone();

    phone.failing.add('clearAll');

    const store = phone.open();

    store.getState().actions.openToday(false);

    expect(store.getState().actions.removeAll()).toBe('failed');
    expect(store.getState().entries).toStrictEqual({});
  });
});
