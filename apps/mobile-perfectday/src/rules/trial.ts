import { addDays, getDay } from '@shared/time';
import { type Rows } from '@/types';
import { type PlusAnswer } from './access';
import { getDoneDays } from './blocks';

const TRIAL_DAYS = 31;

/** What someone did in their free time so far, in numbers they can check. */
export const countTrial = (
  state: Pick<Rows, 'steps' | 'ticks'> & { plus?: PlusAnswer },
): number => {
  const { endsAt, isTrial } = state.plus?.subscription ?? {};

  if (!isTrial || endsAt === undefined) {
    return 0;
  }

  const from = addDays(getDay(endsAt), -TRIAL_DAYS);

  return getDoneDays(state).filter((day) => day >= from).length;
};
