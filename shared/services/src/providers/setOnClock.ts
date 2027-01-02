import { requireOptionalNativeModule } from 'expo';

/**
Our own module, in `apps/mobile-stretch/modules/local-reminders`. This part is only
on iPhones. Another app gets it with `nativeModulesDir` in its package.json.
*/
const localReminders = requireOptionalNativeModule<{
  setOnClockAsync: (reminder: object) => Promise<void>;
}>('LocalReminders');

/** Sets a reminder that keeps to the clock after a flight. */
export const setOnClock = localReminders
  ? (reminder: object): Promise<void> =>
      localReminders.setOnClockAsync(reminder)
  : undefined;
