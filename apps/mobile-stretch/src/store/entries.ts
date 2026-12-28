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
