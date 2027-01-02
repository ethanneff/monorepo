import { sendReportsTo } from '@shared/storage';
import { AppState } from 'react-native';
import { tryToSync } from '@/data/account';
import { refreshReminders } from '@/reminders/reminders';
import { services } from '@/services';

const refresh = (): void => {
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

  return () => {
    front.remove();
  };
};
