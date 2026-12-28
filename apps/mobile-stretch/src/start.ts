import { AppState } from 'react-native';
import { refreshAccess } from '@/access';
import { startAnalytics } from '@/analytics';
import { syncNow } from '@/data/sync';
import { refreshReminders } from '@/reminders';
import { services } from '@/services';
import { sendReportsTo } from '@/store/reporter';

const run = async (task: () => Promise<void>): Promise<void> => {
  try {
    await task();
  } catch (error) {
    services.errors.capture(error);
  }
};

const refresh = (): void => {
  for (const task of [refreshAccess, refreshReminders, syncNow]) {
    void run(task);
  }
};

/** Starts what runs behind the screens. Nothing on screen waits for it. */
export const start = (): (() => void) => {
  sendReportsTo((error) => {
    services.errors.capture(error);
  });
  refresh();

  const stopAnalytics = startAnalytics();
  const stopPurchases = services.purchases.onChange(() => {
    void refreshAccess();
  });
  const front = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      refresh();
    }
  });

  return () => {
    stopAnalytics();
    stopPurchases();
    front.remove();
  };
};
