import { Directory, File } from 'expo-file-system';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { getExportFolder, getPhotoUri } from '@/store/photos';
import { useStretch } from '@/store/store';
import { getExportDays, getTotals, makeData, makePage } from './exportText';

/** Deletes what an export left behind. Everything in it is private. */
export const clearExport = (): void => {
  const root = getExportFolder();

  if (root.exists) {
    root.delete();
  }
};

/** Puts everything the person made into one folder, and says where it is. */
export const writeExport = (): string => {
  clearExport();

  const state = useStretch.getState();
  const today = getDay(now());
  const folder = new Directory(getExportFolder(), `Oddquest ${today}`);
  const photos = new Directory(folder, 'photos');
  const totals = getTotals(state, today);
  const days = getExportDays(
    state,
    (name) => new File(getPhotoUri(name)).exists,
  );

  for (const place of [getExportFolder(), folder, photos]) {
    place.create({ idempotent: true, intermediates: true });
  }

  for (const { photo } of days) {
    if (photo) {
      new File(getPhotoUri(photo.slice('photos/'.length))).copySync(
        new File(folder, photo),
      );
    }
  }

  new File(folder, 'oddquest.json').writeSync(makeData(state, days, totals));
  new File(folder, 'oddquest.html').writeSync(makePage(days, today, totals));

  return folder.uri;
};
