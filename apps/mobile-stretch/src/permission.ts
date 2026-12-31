import { useFocusEffect } from '@react-navigation/native';
import { type RemindersProvider } from '@shared/services';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { turnOnReminders } from '@/reminders';
import { services } from '@/services';

type Permission = Awaited<ReturnType<RemindersProvider['getPermission']>>;

/**
Whether the phone lets Oddquest notify, also after a visit to its settings.
`permission` is left out until the phone answers. `check` asks it again, and
never shows its prompt. `turnOn` may show it, and plans the reminders. `tries` is how
often in a row that failed, although nothing said no.
*/
export const usePermission = (): {
  check: () => Promise<void>;
  permission?: Permission;
  tries: number;
  turnOn: () => ReturnType<typeof turnOnReminders>;
} => {
  const [permission, setPermission] = useState<Permission>();
  const [tries, setTries] = useState(0);

  const check = useCallback(async () => {
    try {
      setPermission(await services.reminders.getPermission());
    } catch (error) {
      services.errors.capture(error);
    }
  }, []);

  const turnOn = useCallback(async () => {
    const result = await turnOnReminders();

    // After a first no, Android may still be asked once more.
    await check();
    setTries((count) => (result === 'failed' ? count + 1 : 0));

    return result;
  }, [check]);

  useFocusEffect(
    useCallback(() => {
      void check();
    }, [check]),
  );

  useEffect(() => {
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void check();
      }
    });

    return () => {
      front.remove();
    };
  }, [check]);

  return { check, permission, tries, turnOn };
};
