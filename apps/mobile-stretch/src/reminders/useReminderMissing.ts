import { usePlanFailed } from '@/reminders';
import { useStretch } from '@/store/store';

/** Whether a daily reminder is wanted and allowed, but the phone did not take it. */
export const useReminderMissing = (): boolean => {
  const isWanted = useStretch(({ reminder }) => reminder !== undefined);
  const hasFailed = usePlanFailed();

  return isWanted && hasFailed;
};
