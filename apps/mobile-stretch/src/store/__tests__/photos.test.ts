import { beforeEach, describe, expect, it } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';
import { makeEntry } from '@/rules/testing';
import { getPhotoUri } from '../photos';
import { clearPhotos, makePhone } from '../testing';

const today = '2026-12-28';

const addPhoto = (name: string): File => {
  const photo = new File(getPhotoUri(name));

  new Directory(Paths.document, 'photos').create({ idempotent: true });
  photo.writeSync('picture');

  return photo;
};

const save = (state: unknown): Record<string, string> => ({
  'stretch/stretch': JSON.stringify({ state, version: 1 }),
});

describe('photos that belong to no memory', () => {
  beforeEach(() => {
    clearPhotos();
  });

  it('are deleted when the app starts', () => {
    expect.assertions(4);

    const kept = addPhoto('kept.png');
    const later = addPhoto('later.png');
    const deleted = addPhoto('deleted.png');
    const orphan = addPhoto('orphan.png');

    makePhone(
      save({
        entries: {
          a: makeEntry(today, { id: 'a', photo: 'kept.png' }),
          b: { photo: 'later.png', source: 'duel', status: 'done' },
          c: makeEntry(today, { deletedAt: 1, id: 'c', photo: 'deleted.png' }),
        },
      }),
    ).open();

    expect(kept.exists).toBe(true);
    expect(later.exists).toBe(true);
    expect(deleted.exists).toBe(false);
    expect(orphan.exists).toBe(false);
  });

  it('stay when nothing was saved', () => {
    expect.assertions(1);

    const photo = addPhoto('a.png');

    makePhone().open();

    expect(photo.exists).toBe(true);
  });

  it.each([
    ['the text is damaged', { 'stretch/stretch': 'damaged' }],
    ['a memory is damaged', save({ entries: { a: { photo: 'a.png' } } })],
  ])('stay when %s, also after the next start', (_, saved) => {
    expect.assertions(2);

    const photo = addPhoto('a.png');
    const phone = makePhone(saved);

    phone.open();

    expect(photo.exists).toBe(true);

    phone.open().getState().actions.goToStep('interests');
    phone.open();

    expect(photo.exists).toBe(true);
  });

  it('stay when a save was lost', () => {
    expect.assertions(1);

    const photo = addPhoto('a.png');
    const phone = makePhone();
    const { actions } = phone.open().getState();

    actions.goToStep('interests');
    phone.files.delete('stretch-1/state');
    phone.open();

    expect(photo.exists).toBe(true);
  });
});
