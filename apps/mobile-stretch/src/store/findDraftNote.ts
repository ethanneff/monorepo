import { findDraft, findEntry } from './entries';
import { joinNotes } from './entryTools';
import { type StretchState } from './types';

/**
What someone wrote about a day and did not save yet. When another phone wrote
about it meanwhile, that note comes first.
*/
export const findDraftNote = (
  state: Pick<StretchState, 'drafts' | 'entries'>,
  id: string,
): string | undefined => {
  const { joins, note } = findDraft(state, id) ?? {};

  return joins ? joinNotes(findEntry(state, id)?.note, note) : note;
};
