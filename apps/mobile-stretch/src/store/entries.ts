import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { type Entry } from '@/types';
import { type Draft, type StretchState } from './types';

export const findEntry = (
  { entries }: Pick<StretchState, 'entries'>,
  id: string,
): Entry | undefined => entries[id];

export const findDraft = (
  { drafts }: Pick<StretchState, 'drafts'>,
  id: string,
): Draft | undefined => drafts[id];

/** Whether something was written, picked, or added that is not saved yet. */
export const hasDraft = (
  state: Pick<StretchState, 'drafts'>,
  id: string,
): boolean => {
  const { longer, note = '', photo } = findDraft(state, id) ?? {};

  return note.trim() !== '' || longer !== undefined || photo !== undefined;
};

/** The time of a change. The clock can go back, and the newest change wins. */
export const getNextTime = (last: number): number => Math.max(now(), last + 1);

/**
Whether an entry is about its challenge's easier version. While it is open, what
the person chose for it counts, and then what they prefer.
*/
export const isEasier = (
  { challengeId, easier, status }: Entry,
  prefersEasier = false,
): boolean =>
  getChallenge(challengeId)?.easier !== undefined &&
  (easier ?? (status === 'active' && prefersEasier));

/** The words of the version someone does, or did. */
export const getEntryText = (
  entry: Entry,
  prefersEasier = false,
): string | undefined => {
  const challenge = getChallenge(entry.challengeId);

  return isEasier(entry, prefersEasier) ? challenge?.easier : challenge?.text;
};
