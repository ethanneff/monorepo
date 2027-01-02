import { type SavedState, type StretchState } from './types';

/** What is written of the state. Hidden entries go back among the others. */
export const toSaved = ({ hidden, ...state }: StretchState): SavedState => ({
  ...state,
  entries: { ...hidden, ...state.entries } as StretchState['entries'],
});
