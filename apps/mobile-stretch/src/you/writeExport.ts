import { Directory, File, Paths } from 'expo-file-system';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { getPhotoUri } from '@/store/photos';
import { useStretch } from '@/store/store';
import { getExportDays, makeData, makePage } from './exportText';

const getRoot = (): Directory => new Directory(Paths.cache, 'export');

/** Deletes what an export left behind. Everything in it is private. */
export const clearExport = (): void => {
  const root = getRoot();

  if (root.exists) {
    root.delete();
  }
};

/** Puts everything the person made into one folder, and says where it is. */
export const writeExport = (): string => {
  clearExport();

  const state = useStretch.getState();
  const today = getDay(now());
  const folder = new Directory(getRoot(), `Stretch ${today}`);
  const photos = new Directory(folder, 'photos');
  const days = getExportDays(
    state,
    (name) => new File(getPhotoUri(name)).exists,
  );

  for (const place of [getRoot(), folder, photos]) {
    place.create({ idempotent: true, intermediates: true });
  }

  for (const { photo } of days) {
    if (photo) {
      new File(getPhotoUri(photo.slice('photos/'.length))).copySync(
        new File(folder, photo),
      );
    }
  }

  new File(folder, 'stretch.json').writeSync(makeData(state, days));
  new File(folder, 'stretch.html').writeSync(makePage(days, today));

  return folder.uri;
};
