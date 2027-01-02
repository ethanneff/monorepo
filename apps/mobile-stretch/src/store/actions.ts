import { attempt } from '@shared/storage';
import { createDraftActions } from './draftActions';
import { createEntryActions } from './entryActions';
import { createFinishAction } from './finishAction';
import { clearCopies, removePhotos } from './photos';
import { createProfileActions } from './profileActions';
import { createStartActions } from './startActions';
import { createSwapActions } from './swapActions';
import { createSyncActions, type Input } from './syncActions';
import { type Actions, type Creator } from './types';

export const createActions =
  ({ clearDisk, isSaved, makeState, report, shelf }: Input): Creator<Actions> =>
  (...api) => ({
    ...createDraftActions({ isSaved, report })(...api),
    ...createEntryActions({ isSaved, report })(...api),
    ...createFinishAction({ isSaved, report })(...api),
    ...createProfileActions(...api),
    ...createStartActions(...api),
    ...createSwapActions(...api),
    ...createSyncActions({ clearDisk, isSaved, makeState, report, shelf })(
      ...api,
    ),
    countPutAway: () => {
      const count = attempt(shelf.count);

      // What can't be read is still there, so it is not called nothing.
      return count.hasFailed ? 1 : count.value;
    },
    countPutAwayDays: () => {
      const count = attempt(shelf.countDays);

      return count.hasFailed ? undefined : count.value;
    },
    removeAll: ({ withPutAway = false } = {}) => {
      const [set, get] = api;
      const { owner, ownerEmail } = get();
      const hasFailed = [
        attempt(clearDisk),
        attempt(() => {
          if (withPutAway) shelf.clear();
          else if (owner !== undefined) {
            for (const name of shelf.find(owner, ownerEmail)) shelf.drop(name);
          }
        }),
        attempt(() => {
          removePhotos(shelf.getPhotos());
        }),
        attempt(() => {
          clearCopies();
        }),
      ].some((step) => step.hasFailed);

      const { actions } = get();

      set({ ...makeState(), actions }, true);

      if (hasFailed) {
        report(new Error('Oddquest could not delete everything'));
      }

      return hasFailed ? 'failed' : 'done';
    },
  });
