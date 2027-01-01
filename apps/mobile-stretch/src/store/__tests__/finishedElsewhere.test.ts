import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';
import { makeEntry } from '@/rules/testing';
import { type Entry } from '@/types';
import { findDraftNote } from '../findDraftNote';
import { selectUnsent } from '../selectors';
import { at, clearPhotos, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';
const taken = 'file:///phone/cache/taken.png';
const photos = new Directory(Paths.document, 'photos');

describe('a day begun here and finished on another phone', () => {
  let phone = makePhone();
  let store = phone.open();
  let id = '';

  const get = () => store.getState();

  const arrive = (changes: Partial<Entry> = {}) => {
    const theirs = makeEntry(today, {
      ...get().entries[id],
      finishedAt: 5,
      longer: 2,
      note: 'From there',
      updatedAt: 5,
      ...changes,
      status: 'done',
    });

    get().actions.mergeRemote({ entries: [theirs] });
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    clearPhotos();
    new File(taken).writeSync('picture');
    phone = makePhone();
    store = phone.open();
    ({ id } = get().actions.openToday(false));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('is added to it, and nothing of either is lost', () => {
    const { actions } = get();

    actions.saveDraft(id, { note: 'From' });
    arrive();
    actions.saveDraft(id, { note: 'From here', photo: taken });

    expect(actions.finish(id, { longer: 5 })).toBe('joined');
    expect(get().entries[id]).toMatchObject({
      finishedAt: 5,
      longer: 5,
      note: 'From there\n\nFrom here',
    });
    expect(get().entries[id].photo).toBeDefined();
    expect(get().entries[id].updatedAt).toBeGreaterThan(5);
    expect(actions.finish(id, { longer: 1, note: 'x' })).toBe('again');
  });

  it('puts its photo with the memory at once, and keeps the words', () => {
    const { actions } = get();

    actions.saveDraft(id, { longer: 5, note: 'Half a', photo: taken });
    arrive();

    // The photo and the answer need no question. The words wait.
    const [photo] = photos.list().map(({ name }) => name);

    expect(get().entries[id]).toMatchObject({
      longer: 2,
      note: 'From there',
      photo,
    });
    expect(findDraftNote(get(), id)).toBe('From there\n\nHalf a');
    expect(selectUnsent(get()).map((entry) => entry.id)).toContain(id);
  });

  it('shows both notes to edit, and saving keeps both', () => {
    const { actions } = get();

    actions.saveDraft(id, { note: 'Half a', photo: taken });
    arrive();
    actions.openDraft(id);
    actions.saveDraft(id, { note: 'From there\n\nHalf a thought' });

    expect(findDraftNote(get(), id)).toBe('From there\n\nHalf a thought');
    expect(actions.saveNote(id, 'From there\n\nHalf a thought')).toBe('done');
    expect(get().entries[id]).toMatchObject({
      longer: 2,
      note: 'From there\n\nHalf a thought',
      photo: expect.any(String),
    });
    expect(photos.list()).toHaveLength(1);
  });

  it('keeps the answer from here when the other phone gave none', () => {
    const { actions } = get();

    actions.saveDraft(id, { longer: 5, photo: taken });
    arrive({ longer: undefined, note: undefined });

    expect(get().entries[id]).toMatchObject({ longer: 5 });
    expect(get().entries[id].photo).toBeDefined();
    expect(get().drafts).toStrictEqual({});
    expect(photos.list()).toHaveLength(1);
  });

  it('keeps a note that changes there while it is edited here', () => {
    const { actions } = get();

    actions.finish(id, { note: 'First' });
    actions.saveDraft(id, { note: 'First, and more' });
    actions.mergeRemote({
      entries: [
        {
          ...get().entries[id],
          note: 'Rewritten there',
          updatedAt: at(today, 20),
        },
      ],
    });
    actions.saveNote(id, 'First, and more');

    expect(get().entries[id].note).toBe('Rewritten there\n\nFirst, and more');
  });

  it('does not say the same words twice', () => {
    const { actions } = get();

    actions.saveDraft(id, { note: 'From there' });
    arrive();
    actions.finish(id, {});

    expect(get().entries[id]).toMatchObject({
      longer: 2,
      note: 'From there',
    });
  });

  it('is deleted when the other phone deleted the memory', () => {
    const { actions } = get();

    actions.saveDraft(id, { note: 'Private', photo: taken });
    arrive({ deletedAt: 6, longer: undefined, note: undefined });

    expect(get().drafts).toStrictEqual({});
    expect(photos.list()).toStrictEqual([]);
    expect(actions.finish(id, {})).toBe('missing');
  });
});
