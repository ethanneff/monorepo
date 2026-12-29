import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';
import { clearPhotos, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const taken = 'file:///phone/cache/taken.png';
const photos = new Directory(Paths.document, 'photos');

/** Where picking a photo, sharing, and exporting leave copies. */
const copies = [
  ['ImagePicker', 'a.jpg'],
  ['shared', 'week.jpg'],
  ['expo-sharing-tmp', 'week.jpg.jpeg'],
  ['export', 'page.html'],
];

const leaveCopies = () => {
  for (const [folder, name] of copies) {
    new Directory(Paths.cache, folder).create({ idempotent: true });
    new File(Paths.cache, folder, name).writeSync('private');
  }
};

const countCopies = () =>
  copies.filter((path) => new File(Paths.cache, ...path).exists).length;

const resetPhone = (): void => {
  clearPhotos();
  new File(taken).writeSync('picture');
};

describe('what is left behind', () => {
  beforeEach(() => {
    resetPhone();
  });

  it('by sharing, exporting, and picking is gone with everything else', () => {
    const store = makePhone().open();

    leaveCopies();

    expect(countCopies()).toBe(copies.length);

    store.getState().actions.removeAll();

    expect(countCopies()).toBe(0);
  });

  it('is gone when the app starts', () => {
    leaveCopies();
    makePhone().open();

    expect(countCopies()).toBe(0);
  });

  it('by the photo picker is gone once the app keeps the photo', () => {
    const store = makePhone().open();
    const { id } = store.getState().actions.openToday(false);

    leaveCopies();
    store.getState().actions.saveDraft(id, {
      photo: new File(Paths.cache, 'ImagePicker/a.jpg').uri,
    });

    expect(countCopies()).toBe(copies.length - 1);
    expect(photos.list()).toHaveLength(1);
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
      actions.saveDraft(id, { note: 'Two' });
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
      /One|Two|damaged/u,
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
