import { useCallback, useEffect, useState } from 'react';
import { turnOnReminders } from '@/reminders';
import { services } from '@/services';

/** Whether the phone may show the reminder before a trial ends. */
export const useReminderPermission = () => {
  const [permission, setPermission] = useState<
    'denied' | 'granted' | 'unasked'
  >();

  useEffect(() => {
    let isCurrent = true;

    const ask = async (): Promise<void> => {
      try {
        const answer = await services.reminders.getPermission();

        if (isCurrent) {
          setPermission(answer);
        }
      } catch (error) {
        services.errors.capture(error);
      }
    };

    void ask();

    return () => {
      isCurrent = false;
    };
  }, []);

  /** Lets the phone ask. */
  const turnOn = useCallback(async () => {
    const result = await turnOnReminders();

    setPermission(result === 'failed' ? 'unasked' : result);
  }, []);

  return { permission, turnOn };
};
