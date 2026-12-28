import { attempt } from './attempt';
import { createEntryActions } from './entryActions';
import { removePhotos } from './photos';
import { createProfileActions } from './profileActions';
import { createStartActions } from './startActions';
import { createSyncActions, type Input } from './syncActions';
import { type Actions, type Creator } from './types';

export const createActions =
  ({ clearDisk, isSaved, makeState, report, shelf }: Input): Creator<Actions> =>
  (...api) => ({
    ...createEntryActions({ isSaved, report })(...api),
    ...createProfileActions(...api),
    ...createStartActions(...api),
    ...createSyncActions({ clearDisk, isSaved, makeState, report, shelf })(
      ...api,
    ),
    removeAll: () => {
      const [set, get] = api;
      const { owner } = get();
      const hasFailed = [
        attempt(clearDisk),
        attempt(() => {
          if (owner !== undefined) shelf.drop(owner);
        }),
        attempt(() => {
          removePhotos(shelf.getPhotos());
        }),
      ].some((step) => step.hasFailed);

      const { actions, settings } = get();

      // Deleting everything must not change the answer about statistics.
      set({ ...makeState(), actions, settings }, true);

      if (hasFailed) {
        report(new Error('Stretch could not delete everything'));
      }

      return hasFailed ? 'failed' : 'done';
    },
  });
