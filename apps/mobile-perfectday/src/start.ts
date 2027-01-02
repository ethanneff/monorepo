import { sendReportsTo } from '@shared/storage';
import { AppState } from 'react-native';
import { tryToSync } from '@/data/account';
import { refreshPlus } from '@/plus/access';
import { refreshReminders } from '@/reminders/reminders';
import { services } from '@/services';

const refresh = (): void => {
  void refreshPlus();
  void refreshReminders();
  void tryToSync();
};

/** Starts what runs behind the screens. Nothing on screen waits for it. */
export const start = (): (() => void) => {
  sendReportsTo((error) => {
    services.errors.capture(error);
  });
  refresh();

  const front = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      refresh();
    }
  });

  // A purchase can also come from another phone, or from a parent who said yes.
  const stop = services.purchases.onChange(() => {
    void refreshPlus();
  });

  return () => {
    stop();
    front.remove();
  };
};
