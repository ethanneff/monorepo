import { type NavigationContainerRefWithCurrent } from '@react-navigation/native';
import { services } from '@/services';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { type Routes } from './routes';

/** Opens Today, where the block waits, also when the tap started the app. */
export const followReminders = (
  navigation: NavigationContainerRefWithCurrent<Routes>,
): (() => void) =>
  services.reminders.onOpen(() => {
    if (Object.hasOwn(useDay.getState().profiles, ME)) {
      navigation.reset({
        routes: [{ name: 'Tabs', state: { routes: [{ name: 'Today' }] } }],
      });
    }
  });
