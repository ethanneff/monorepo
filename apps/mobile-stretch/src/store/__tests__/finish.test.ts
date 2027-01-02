import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { getReported, secret } from '@shared/storage/testing';
import { Directory, File, Paths } from 'expo-file-system';
import { getPoints } from '@/rules/points';
import { findEntry } from '../entries';
import { getProgress } from '../journey';
import { getPhotoUri } from '../photos';
import { selectRecapDue, selectStreak } from '../selectors';
import { at, clearPhotos, makePhone } from '../testing';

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
    expect(entry?.photo).toMatch(/^[\w-]+\.png$/u);
    expect(new File(getPhotoUri(String(entry?.photo))).textSync()).toBe(
      'picture',
    );
  });

  it('counts the first one for the day it was done, however late', () => {
    const { actions } = store.getState();
    const first = actions.startFirst('mindful-001');

    jest.setSystemTime(at('2027-01-08', 8));

    expect(actions.finish(first.id, { longer: 4 })).toBe('done');
    expect(findEntry(store.getState(), first.id)?.day).toBe('2027-01-08');
    expect(
      selectRecapDue(store.getState(), at('2027-01-08', 8)),
    ).toBeUndefined();
  });

  it('changes nothing the second time', () => {
    expect.assertions(4);

    const { actions } = store.getState();

    actions.finish(id, { longer: 4, photo: taken });

    const { entries } = store.getState();

    jest.setSystemTime(at(today, 11));

    expect(actions.finish(id, { longer: 1, note: 'x', photo: taken })).toBe(
      'again',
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

    actions.saveDraft(id, { note: 'Still here' });

    expect(actions.finish(id, { photo: `file:///gone/${secret}.png` })).toBe(
      'photoFailed',
    );
    expect(store.getState()).toMatchObject({
      drafts: { [id]: { note: 'Still here' } },
      entries: { [id]: { status: 'active' } },
    });
    expect(phone.reports).toHaveLength(1);
    expect(getReported(phone.reports)).not.toContain(secret);
  });

  it('keeps the note it was given as a draft when the photo fails', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.saveDraft(id, { note: 'Old' });
    actions.finish(id, { note: 'New', photo: 'file:///gone/a.png' });

    expect(phone.open().getState().drafts).toStrictEqual({
      [id]: { note: 'New' },
    });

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
      drafts: { [id]: { longer: 4, note: 'Only here' } },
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

  it('keeps a memory whose deletion was not saved, and can try again', () => {
    expect.assertions(5);

    const { actions } = store.getState();

    actions.finish(id, { photo: taken });
    phone.failing.add('set');

    expect(actions.removeEntry(id)).toBe('notSaved');
    expect(store.getState().entries[id].deletedAt).toBeUndefined();
    expect(photos.list()).toHaveLength(1);

    phone.failing.clear();

    expect(actions.removeEntry(id)).toBe('done');
    expect(photos.list()).toStrictEqual([]);
  });

  it('uses the draft unless another note is given, then clears it', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.saveDraft(id, { note: 'Drafted' });
    actions.finish(id, {});

    expect(store.getState().entries[id].note).toBe('Drafted');
    expect(store.getState().drafts).toStrictEqual({});
  });

  it('has no note when the person emptied it', () => {
    expect.assertions(1);

    const { actions } = store.getState();

    actions.saveDraft(id, { note: 'Drafted' });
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

  it('loses its note and photo when deleted', () => {
    expect.assertions(4);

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
  });

  it('gives its day back when today’s is deleted, with the same challenge', () => {
    const { actions } = store.getState();
    const { challengeId } = actions.openToday(false);

    actions.finish(id, { longer: 4 });
    actions.removeEntry(id);

    const again = actions.openToday(false);

    expect(again).toMatchObject({ challengeId, day: today, status: 'active' });
    expect(again.id).not.toBe(id);
    expect(actions.openToday(false)).toBe(again);

    actions.finish(again.id, { longer: 5 });

    expect(selectStreak(store.getState(), today).total).toBe(1);
    expect(actions.openToday(false).id).toBe(again.id);
  });

  it('gives a journey’s day back too, and goes on after it', () => {
    const { actions } = store.getState();

    actions.startJourney('courage', true);

    const first = actions.openToday(true);

    actions.finish(first.id, {});
    actions.removeEntry(first.id);

    const again = actions.openToday(true);

    expect(again).toMatchObject({
      challengeId: first.challengeId,
      journeyId: 'courage',
      source: 'journey',
    });

    actions.finish(again.id, {});

    expect(getProgress(store.getState(), true).done).toBe(1);
  });
});
