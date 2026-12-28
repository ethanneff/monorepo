import { attempt } from './attempt';
import { createEntryActions } from './entryActions';
import { removePhotos } from './photos';
import { createProfileActions } from './profileActions';
import { createStartActions } from './startActions';
import {
  type Actions,
  type Creator,
  type Report,
  type StretchState,
} from './types';

type Input = {
  clearDisk: () => void;
  makeState: () => StretchState;
  report: Report;
};

export const createActions =
  ({ clearDisk, makeState, report }: Input): Creator<Actions> =>
  (...api) => ({
    ...createEntryActions(report)(...api),
    ...createProfileActions(...api),
    ...createStartActions(...api),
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
