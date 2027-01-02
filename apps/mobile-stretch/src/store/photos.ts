import { isFields } from '@shared/storage';
import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { type StretchState } from './types';

/** Where the phone's photo picker puts its own copy of a photo. */
const PICKER = 'ImagePicker';
const SHARED = 'shared';
/** Where `expo-sharing` puts a copy of its own on an iPhone. */
const SENT = 'expo-sharing-tmp';
const EXPORT = 'export';

const getFolder = (): Directory => new Directory(Paths.document, 'photos');

/** Holds an export until it is handed over. Everything in it is private. */
export const getExportFolder = (): Directory =>
  new Directory(Paths.cache, EXPORT);

/** Where a kept photo is now. The folder moves with every app update. */
export const getPhotoUri = (name: string): string =>
  new File(getFolder(), name).uri;

/** The names of every photo that a memory or a draft still holds. */
export const getPhotoNames = ({
  drafts = {},
  entries = {},
  hidden = {},
}: Partial<Pick<StretchState, 'drafts' | 'entries' | 'hidden'>>): string[] =>
  [
    ...Object.values(entries),
    ...Object.values(hidden),
    ...Object.values(drafts),
  ].flatMap((item: unknown) =>
    isFields(item) &&
    item.deletedAt === undefined &&
    typeof item.photo === 'string'
      ? item.photo
      : [],
  );

/** Copies a photo into the app and returns its name. Throws when it can't. */
export const keepPhoto = (uri: string): string => {
  const folder = getFolder();
  const photo = new File(uri);
  const name = `${randomUUID()}${photo.extension || '.jpg'}`;

  folder.create({ idempotent: true, intermediates: true });
  photo.copySync(new File(folder, name));

  return name;
};

export const removePhoto = (name: string): void => {
  const photo = new File(getFolder(), name);

  if (photo.exists) {
    photo.delete();
  }
};

/** Deletes the picker's copy of a photo the app has kept, never the original. */
export const removePicked = (uri: string): void => {
  const photo = new File(uri);

  if (uri.includes(`/${PICKER}/`) && photo.exists) {
    photo.delete();
  }
};

/** Deletes the photos of copies and removals that were cut short. */
export const sweepPhotos = (kept: Set<string>): void => {
  const folder = getFolder();

  if (!folder.exists) {
    return;
  }

  for (const photo of folder.list()) {
    if (!kept.has(photo.name)) {
      photo.delete();
    }
  }
};

/** Deletes every photo, except those of people whose data was put away. */
export const removePhotos = (kept: string[]): void => {
  const folder = getFolder();

  if (kept.length > 0) {
    sweepPhotos(new Set(kept));
  } else if (folder.exists) {
    folder.delete();
  }
};

/**
Moves a picture made for sharing to a place that `clearCopies` knows. It can hold
a note or a photo. The one before it is deleted.
*/
export const holdShared = (uri: string, name: string): string => {
  const folder = new Directory(Paths.cache, SHARED);

  if (folder.exists) {
    folder.delete();
  }

  folder.create({ idempotent: true, intermediates: true });

  const picture = new File(folder, name);

  new File(uri).moveSync(picture);

  return picture.uri;
};

/**
Deletes the copies of private things that sharing, exporting, and picking a photo
leave behind. Throws when it can't, or when one is still there. While a photo is
being picked, the picker's copy has to stay.
*/
export const clearCopies = (withPicked = true): void => {
  const folders = [SHARED, SENT, EXPORT, ...(withPicked ? [PICKER] : [])].map(
    (name) => new Directory(Paths.cache, name),
  );

  for (const folder of folders) {
    if (folder.exists) {
      folder.delete();
    }
  }

  if (folders.some((folder) => folder.exists)) {
    throw new Error('Oddquest could not delete its copies');
  }
};

/** Deletes the copies of photos that showing them leaves behind. Never rejects. */
export const clearShown = async (): Promise<'done' | 'failed'> => {
  try {
    await Image.clearMemoryCache();

    return (await Image.clearDiskCache()) ? 'done' : 'failed';
  } catch {
    return 'failed';
  }
};
