import { AppState } from 'react-native';
import { refreshAccess } from '@/access';
import { syncNow } from '@/data/sync';
import { recoverPhoto } from '@/memories/pickPhoto';
import { refreshReminders } from '@/reminders';
import { services } from '@/services';
import { sendReportsTo } from '@/store/reporter';
import { refreshUpdate } from '@/update/update';

const run = async (task: () => Promise<void>): Promise<void> => {
  try {
    await task();
  } catch (error) {
    services.errors.capture(error);
  }
};

const refresh = (): void => {
  for (const task of [
    refreshUpdate,
    refreshAccess,
    refreshReminders,
    syncNow,
  ]) {
    void run(task);
  }
};

/** Starts what runs behind the screens. Nothing on screen waits for it. */
export const start = (): (() => void) => {
  sendReportsTo((error) => {
    services.errors.capture(error);
  });
  void recoverPhoto();
  refresh();

  const stopPurchases = services.purchases.onChange(() => {
    void refreshAccess();
  });
  const front = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      refresh();
    }
  });

  return () => {
    stopPurchases();
    front.remove();
  };
};
