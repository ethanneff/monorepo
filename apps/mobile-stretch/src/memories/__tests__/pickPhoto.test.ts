import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';
import {
  getPendingResultAsync,
  launchImageLibraryAsync,
} from 'expo-image-picker';
import { Platform } from 'react-native';
import { findDraft } from '@/store/entries';
import { useStretch } from '@/store/store';
import { clearPhotos, makePhone } from '@/store/testing';
import { pickPhoto, recoverPhoto } from '../pickPhoto';

const uri = 'file:///phone/cache/ImagePicker/a.jpg';
const picked = {
  assets: [{ height: 1, uri, width: 1 }],
  canceled: false as const,
};

/** What the phone's picker leaves behind. */
const putCopy = () => {
  new Directory(Paths.cache, 'ImagePicker').create({ idempotent: true });
  new File(uri).writeSync('picture');
};

const get = () => useStretch.getState();
const getPicking = () => get().picking;

/** Android closed the app while someone was picking a photo for this day. */
const comeBack = async (id: string) => {
  useStretch.setState({ picking: id });
  jest.mocked(getPendingResultAsync).mockResolvedValueOnce(picked);
  await recoverPhoto();
};

describe('picking a photo', () => {
  beforeEach(() => {
    get().actions.removeAll();
    clearPhotos();
    putCopy();
    jest.replaceProperty(Platform, 'OS', 'android');
  });

  it('remembers the day it is for, only while the phone’s photos are open', async () => {
    const seen: (string | undefined)[] = [];

    jest.mocked(launchImageLibraryAsync).mockImplementationOnce(() => {
      seen.push(getPicking());

      return Promise.resolve(picked);
    });

    await expect(pickPhoto('library', 'a')).resolves.toStrictEqual({
      status: 'done',
      uri,
    });
    expect([...seen, getPicking()]).toStrictEqual(['a', undefined]);
  });

  // HEIC, an iPhone's own format, is a broken picture in an export.
  it('asks an iPhone for a format that every browser shows', async () => {
    await pickPhoto('library');

    expect(launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        preferredAssetRepresentationMode: 'compatible',
      }),
    );
  });

  it('comes back for an open day after Android closed the app', async () => {
    const { id } = get().actions.openToday(false);

    get().actions.saveDraft(id, { note: 'Kept' });
    await comeBack(id);

    expect(findDraft(get(), id)).toStrictEqual({
      note: 'Kept',
      photo: expect.any(String),
    });
    expect(getPicking()).toBeUndefined();
    expect(new File(uri).exists).toBe(false);
  });

  it('comes back for a memory too', async () => {
    const { id } = get().actions.openToday(false);

    get().actions.finish(id, {});
    await comeBack(id);

    expect(get().entries[id].photo).toBeDefined();
  });

  it('asks nothing when no photo was being picked', async () => {
    await recoverPhoto();

    expect(getPendingResultAsync).not.toHaveBeenCalled();
  });

  it('forgets the day when the phone fails, and never rejects', async () => {
    useStretch.setState({ picking: 'a' });
    jest.mocked(getPendingResultAsync).mockRejectedValueOnce(new Error('No'));

    await expect(recoverPhoto()).resolves.toBeUndefined();
    expect(getPicking()).toBeUndefined();
  });

  it('leaves the picker’s copy alone when the app starts meanwhile', () => {
    const phone = makePhone();

    phone.open().setState({ picking: 'a' });
    putCopy();
    phone.open();

    expect(new File(uri).exists).toBe(true);
  });
});
