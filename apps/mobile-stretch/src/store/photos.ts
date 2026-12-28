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

export const removePhotos = (): void => {
  const folder = getFolder();

  if (folder.exists) {
    folder.delete();
  }
};
