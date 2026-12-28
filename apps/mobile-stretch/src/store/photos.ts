import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

const getFolder = (): Directory => new Directory(Paths.document, 'photos');

/** Where a kept photo is now. The folder moves with every app update. */
export const getPhotoUri = (name: string): string =>
  new File(getFolder(), name).uri;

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

/** Deletes the photos of copies and removals that were cut short. */
export const sweepPhotos = (kept: Set<unknown>): void => {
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
