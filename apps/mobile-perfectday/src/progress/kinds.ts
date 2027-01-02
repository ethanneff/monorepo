import { type DayKind } from '@/rules/weeks';

/** What a day looks like to someone who can't see its circle. */
export const kindTexts: Record<DayKind, string> = {
  done: 'good day',
  later: 'still to come',
  missed: 'no good day',
  open: 'not done yet',
  skipped: 'spare day',
};
