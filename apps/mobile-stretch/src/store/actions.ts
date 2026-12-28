import { attempt } from './attempt';
import { createEntryActions } from './entryActions';
import { removePhotos } from './photos';
import { createProfileActions } from './profileActions';
import { createStartActions } from './startActions';
import { createSyncActions } from './syncActions';
import {
  type Actions,
  type Creator,
  type Report,
  type StretchState,
} from './types';

type Input = {
  clearDisk: () => void;
  isSaved: () => boolean;
  makeState: () => StretchState;
  report: Report;
};

export const createActions =
  ({ clearDisk, isSaved, makeState, report }: Input): Creator<Actions> =>
  (...api) => ({
    ...createEntryActions({ isSaved, report })(...api),
    ...createProfileActions(...api),
    ...createStartActions(...api),
    ...createSyncActions(...api),
    removeAll: () => {
      const [set, get] = api;
      const hasFailed = [attempt(clearDisk), attempt(removePhotos)].some(
        (step) => step.hasFailed,
      );

      set({ ...makeState(), actions: get().actions }, true);

      if (hasFailed) {
        report(new Error('Stretch could not delete everything'));
      }

      return hasFailed ? 'failed' : 'done';
    },
  });
