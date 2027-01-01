import { beforeEach, describe, expect, it } from '@jest/globals';
import { File } from 'expo-file-system';
import { makeEntry } from '@/rules/testing';
import { getPhotoUri } from '@/store/photos';
import { useStretch } from '@/store/store';
import { clearPhotos } from '@/store/testing';
import {
  addPhoto,
  deleteMemory,
  discardDraft,
  dropPhoto,
  saveDraft,
} from '../editMemory';

const picked = 'file:///phone/picked.png';

const getEntry = () => useStretch.getState().entries.a;

const setEntry = (note?: string) => {
  useStretch.setState({
    drafts: {},
    entries: { a: makeEntry('2026-12-20', { id: 'a', note, updatedAt: 5 }) },
  });
};

describe('editing a memory', () => {
  beforeEach(() => {
    clearPhotos();
    new File(picked).writeSync('picture');
    setEntry('Old words');
  });

  it('keeps unsaved words apart from the note until they are saved', () => {
    saveDraft('a', 'Half a sen');

    expect(getEntry().note).toBe('Old words');
    expect(useStretch.getState().drafts.a.note).toBe('Half a sen');

    discardDraft('a');

    expect(useStretch.getState().drafts).toStrictEqual({});
  });

  it('adds a photo and deletes it from the phone when it is removed', () => {
    expect(addPhoto('a', picked)).toBe('done');

    const { photo = '' } = getEntry();

    expect(new File(getPhotoUri(photo)).exists).toBe(true);

    dropPhoto('a');

    expect(getEntry().photo).toBeUndefined();
    expect(new File(getPhotoUri(photo)).exists).toBe(false);
  });

  it('says when a photo can not be copied, and changes nothing', () => {
    const before = getEntry();

    expect(addPhoto('a', 'file:///phone/gone.png')).toBe('failed');
    expect(getEntry()).toBe(before);
  });

  it('deletes the memory with everything typed in it', () => {
    saveDraft('a', 'Half a sen');
    deleteMemory('a');

    expect(getEntry().deletedAt).toBeDefined();
    expect(getEntry().note).toBeUndefined();
    expect(useStretch.getState().drafts).toStrictEqual({});
  });

  it('leaves a deleted memory alone', () => {
    deleteMemory('a');

    const deleted = getEntry();

    useStretch.getState().actions.saveNote('a', 'Too late');
    saveDraft('a', 'Too late');

    expect(addPhoto('a', picked)).toBe('failed');
    expect(getEntry()).toBe(deleted);
    expect(useStretch.getState().drafts).toStrictEqual({});
  });
});
