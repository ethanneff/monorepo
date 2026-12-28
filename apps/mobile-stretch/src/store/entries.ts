import { now } from '@/clock';
import { type Entry } from '@/types';
import { type StretchState } from './types';

export const findEntry = (
  { entries }: Pick<StretchState, 'entries'>,
  id: string,
): Entry | undefined => entries[id];

export const findDraft = (
  { drafts }: Pick<StretchState, 'drafts'>,
  id: string,
): string | undefined => drafts[id];

export const hasDraft = (
  state: Pick<StretchState, 'drafts'>,
  id: string,
): boolean => Boolean(findDraft(state, id)?.trim());

/** The time of a change. The clock can go back, and the newest change wins. */
export const getNextTime = (last: number): number => Math.max(now(), last + 1);
