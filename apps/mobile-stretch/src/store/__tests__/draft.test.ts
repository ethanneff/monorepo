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
import { getPhotoUri } from '../photos';
import { selectUnsent } from '../selectors';
import { at, clearPhotos, makePhone, secret } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';
const taken = 'file:///phone/cache/taken.png';
const other = 'file:///phone/cache/other.png';
const photos = new Directory(Paths.document, 'photos');

describe('an answer that is not saved yet', () => {
  let phone = makePhone();
  let store = phone.open();
  let id = '';

  const get = () => store.getState();
  const draft = () => get().drafts[id];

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
    new File(other).writeSync('other');
    phone = makePhone();
    store = phone.open();
    ({ id } = get().actions.openToday(false));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps the note, the rating, and the photo when the app closes', () => {
    const { actions } = get();

    actions.saveDraft(id, { longer: 4 });
    actions.saveDraft(id, { note: 'My words' });

    expect(actions.saveDraft(id, { photo: taken })).toBe('done');

    store = phone.open();

    expect(draft()).toMatchObject({ longer: 4, note: 'My words' });
    expect(new File(getPhotoUri(String(draft().photo))).textSync()).toBe(
      'picture',
    );

    get().actions.finish(id, {});

    expect(get().entries[id]).toMatchObject({
      longer: 4,
      note: 'My words',
      photo: photos.list()[0].name,
      status: 'done',
    });
    expect(get().drafts).toStrictEqual({});
  });

  it('remembers that someone began, with nothing in it', () => {
    get().actions.saveDraft(id, {});

    expect(phone.open().getState().drafts).toStrictEqual({ [id]: {} });
    expect(get().actions.swap(id, false)).toBe('done');
  });

  it('takes one part out and leaves the others', () => {
    const { actions } = get();

    actions.saveDraft(id, { longer: 4, note: 'Kept', photo: taken });
    actions.saveDraft(id, { photo: undefined });

    expect(draft()).toStrictEqual({ longer: 4, note: 'Kept' });
    expect(photos.list()).toStrictEqual([]);
  });

  it('holds one photo, the last one', () => {
    const { actions } = get();

    actions.saveDraft(id, { photo: taken });
    actions.saveDraft(id, { photo: other });

    expect(photos.list()).toHaveLength(1);
    expect(new File(getPhotoUri(String(draft().photo))).textSync()).toBe(
      'other',
    );
  });

  it('stays as it was when a photo can not be kept', () => {
    const { actions } = get();

    actions.saveDraft(id, { note: 'Kept', photo: taken });

    const before = draft();

    expect(actions.saveDraft(id, { photo: `file:///gone/${secret}` })).toBe(
      'photoFailed',
    );
    expect(draft()).toStrictEqual(before);
    expect(phone.reports.map(({ message }) => message)).toStrictEqual([
      'Stretch could not keep a photo',
    ]);
  });

  it('is deleted with its photo', () => {
    const { actions } = get();

    actions.saveDraft(id, { note: 'Gone', photo: taken });
    actions.discardDraft(id);

    expect(get().drafts).toStrictEqual({});
    expect(photos.list()).toStrictEqual([]);
    expect(phone.files.values().toArray().join(' ')).not.toContain('Gone');
  });

  it('is asked about before a swap, and its photo goes with it', () => {
    const { actions } = get();

    actions.saveDraft(id, { photo: taken });

    expect(actions.swap(id, false)).toBe('hasDraft');
    expect(actions.swap(id, false, { discardDraft: true })).toBe('done');
    expect(photos.list()).toStrictEqual([]);
  });

  it('is not kept for a day that is swapped or deleted', () => {
    const { actions } = get();

    actions.swap(id, false);

    expect(actions.saveDraft(id, { note: 'Late' })).toBe('missing');

    const next = actions.openToday(false).id;

    actions.finish(next, {});
    actions.removeEntry(next);

    expect(actions.saveDraft(next, { note: 'Late' })).toBe('missing');
    expect(get().drafts).toStrictEqual({});
  });

  describe('when another phone let go of it meanwhile', () => {
    it.each([
      ['swapped', { status: 'swapped' }],
      ['put back', { deletedAt: 5 }],
    ] as const)('is still saved after it was %s', (_, change) => {
      const { actions } = get();

      actions.saveDraft(id, {});
      actions.mergeRemote({
        entries: [{ ...get().entries[id], ...change, updatedAt: 5 }],
      });

      actions.saveDraft(id, { note: 'From here', photo: taken });

      expect(actions.finish(id, { longer: 5 })).toBe('done');
      expect(get().entries[id]).toMatchObject({
        longer: 5,
        note: 'From here',
        photo: expect.any(String),
        status: 'done',
      });
      expect(get().entries[id].deletedAt).toBeUndefined();
      expect(selectUnsent(get()).map((entry) => entry.id)).toContain(id);
      expect(get().drafts).toStrictEqual({});
    });
  });

  describe('when another phone finished the day meanwhile', () => {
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
});
