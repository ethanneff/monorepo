import { now } from '@shared/time';
import { getChallenge } from '@/challenges/library';
import { suitsChoices } from '@/challenges/pickPool';
import { type Ability, type Choices } from '@/challenges/types';
import { getVersion, needsEasier } from '@/challenges/version';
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

/**
Whether an entry can still be finished here. Another phone can swap it, or put
it back, after someone here began to save it. That started a draft, and letting
go of it on this phone deletes the draft.
*/
export const canFinish = (
  state: Pick<StretchState, 'drafts' | 'entries'>,
  id: string,
): boolean => {
  const entry = findEntry(state, id);

  return (
    entry !== undefined &&
    entry.status !== 'done' &&
    ((entry.status === 'active' && entry.deletedAt === undefined) ||
      findDraft(state, id) !== undefined)
  );
};

/** The time of a change. The clock can go back, and the newest change wins. */
export const getNextTime = (last: number): number => Math.max(now(), last + 1);

/**
Whether an entry is about its challenge's easier version. Until it is done, what
the person chose for it counts, and then whether the first version asks for
something they find hard (`choices.hard`).
*/
export const isEasier = (
  { challengeId, easier, status }: Entry,
  hard?: Ability[],
): boolean => {
  const challenge = getChallenge(challengeId);

  return (
    challenge?.easier !== undefined &&
    (easier ?? (status !== 'done' && needsEasier(challenge, hard)))
  );
};

/** The words of the version someone does, or did. */
export const getEntryText = (
  entry: Entry,
  hard?: Ability[],
): string | undefined => {
  const challenge = getChallenge(entry.challengeId);

  return challenge && getVersion(challenge, isEasier(entry, hard)).text;
};

/**
Whether new choices leave out an entry's challenge, so it can be swapped for free.
A journey grows bolder than the comfort level on purpose, so that alone says nothing.
*/
export const isUnsuited = (
  { challengeId, source }: Entry,
  choices: Choices,
): boolean => {
  const challenge = getChallenge(challengeId);

  return (
    challenge !== undefined &&
    !suitsChoices(
      challenge,
      source === 'journey' ? { ...choices, comfort: 3 } : choices,
    )
  );
};
