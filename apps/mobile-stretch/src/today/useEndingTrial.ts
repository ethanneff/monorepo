import { getDay } from '@shared/time';
import { useAccess } from '@/access';
import { type Trial, useTrial } from '@/plus/useTrial';
import { getTrialNotice } from '@/reminders/plan';

/**
The free trial from the day of its reminder on. Today shows it whether or not
the phone may remind.
*/
export const useEndingTrial = (day: string): Trial | undefined => {
  const { subscription } = useAccess();
  const trial = useTrial();
  const { endsAt } = subscription;

  return endsAt !== undefined && getDay(getTrialNotice(endsAt)) <= day
    ? trial
    : undefined;
};
