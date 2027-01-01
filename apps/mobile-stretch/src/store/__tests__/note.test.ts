import { beforeEach, describe, expect, it } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';
import { makeEntry } from '@/rules/testing';
import { clearPhotos, makePhone } from '../testing';

const open = () => {
  const phone = makePhone();
  const store = phone.open();
  const { saveNote } = store.getState().actions;

  store.setState({
    drafts: { a: { note: 'New words' } },
    entries: {
      a: makeEntry('2026-12-20', { id: 'a', note: 'Old words', updatedAt: 5 }),
    },
  });

  return { phone, saveNote, store };
};

describe('the note of a memory', () => {
  it('is changed, and counts as the newest change', () => {
    const { phone, saveNote, store } = open();

    expect(saveNote('a', 'New words')).toBe('done');
    expect(store.getState().entries.a).toMatchObject({
      note: 'New words',
      status: 'done',
    });
    expect(store.getState().entries.a.updatedAt).toBeGreaterThan(5);
    expect(store.getState().drafts).toStrictEqual({});
    expect(phone.files.values().toArray().join(' ')).not.toContain('Old words');
  });

  it('is empty when only spaces are left, so no older one comes back', () => {
    const { saveNote, store } = open();

    saveNote('a', ' \n ');

    expect(store.getState().entries.a.note).toBe('');
  });

  it('stays as it was when the phone can not save, with the new words kept', () => {
    const { phone, saveNote, store } = open();
    const before = store.getState().entries.a;

    phone.failing.add('set');

    expect(saveNote('a', 'New words')).toBe('notSaved');
    expect(store.getState().entries.a).toStrictEqual(before);
    expect(store.getState().drafts).toStrictEqual({
      a: { note: 'New words' },
    });

    phone.failing.clear();

    expect(saveNote('a', 'New words')).toBe('done');
    expect(phone.open().getState().entries.a.note).toBe('New words');
  });

  it('is left alone once the memory is deleted', () => {
    const { saveNote, store } = open();

    store.getState().actions.removeEntry('a');

    expect(saveNote('a', 'Too late')).toBe('missing');
    expect(store.getState().entries.a.note).toBeUndefined();
  });
});

describe('the photo of a memory', () => {
  const picked = 'file:///phone/cache/taken.png';
  const photos = new Directory(Paths.document, 'photos');

  beforeEach(() => {
    clearPhotos();
    new File(picked).writeSync('picture');
  });

  it('is not called added when the phone can not save it', () => {
    const { phone, store } = open();
    const { setPhoto } = store.getState().actions;
    const before = store.getState().entries.a;

    phone.failing.add('set');

    expect(setPhoto('a', picked)).toBe('notSaved');
    expect(store.getState().entries.a).toStrictEqual(before);
    expect(photos.list()).toStrictEqual([]);
    // It can have been taken in the app, and exist nowhere else.
    expect(new File(picked).exists).toBe(true);

    phone.failing.clear();

    setPhoto('a', picked);

    expect(phone.open().getState().entries.a.photo).toBeDefined();
  });

  it('is not called removed either', () => {
    const { phone, store } = open();
    const { setPhoto } = store.getState().actions;

    setPhoto('a', picked);
    phone.failing.add('set');

    expect(setPhoto('a')).toBe('notSaved');
    expect(store.getState().entries.a.photo).toBeDefined();
    expect(photos.list()).toHaveLength(1);

    phone.failing.clear();

    expect([setPhoto('a'), photos.list().length]).toStrictEqual(['done', 0]);
  });

  it('leaves the time of the note alone, so a later one still wins', () => {
    const { store } = open();
    const { actions } = store.getState();

    actions.setPhoto('a', picked);
    actions.setRating('a', 2);

    expect(store.getState().entries.a).toMatchObject({ noteAt: 5 });
    expect(store.getState().entries.a.updatedAt).toBeGreaterThan(5);

    actions.mergeRemote({
      entries: [
        makeEntry('2026-12-20', { id: 'a', note: 'There', updatedAt: 6 }),
      ],
    });

    expect(store.getState().entries.a).toMatchObject({
      longer: 2,
      note: 'There',
    });
  });
});
