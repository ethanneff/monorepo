import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { services } from '@/services';

/** Whether the phone lets us remind, also after a visit to its settings. */
export const usePermission = () => {
  const [permission, setPermission] = useState<
    'denied' | 'granted' | 'unasked'
  >();

  const check = useCallback(async () => {
    try {
      setPermission(await services.reminders.getPermission());
    } catch (error) {
      services.errors.capture(error);
    }
  }, []);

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

  return { check, permission };
};
