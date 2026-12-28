import { attempt } from './attempt';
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
        attempt(clearCopies),
      ].some((step) => step.hasFailed);

      const { actions } = get();

      set({ ...makeState(), actions }, true);

      if (hasFailed) {
        report(new Error('Stretch could not delete everything'));
      }

      return hasFailed ? 'failed' : 'done';
    },
  });
