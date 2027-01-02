import { type NavigationContainerRefWithCurrent } from '@react-navigation/native';
import { services } from '@/services';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { type Routes } from './routes';

/** Opens Today with the block of the reminder, also when the tap started the app. */
export const followReminders = (
  navigation: NavigationContainerRefWithCurrent<Routes>,
): (() => void) =>
  services.reminders.onOpen((id) => {
    if (!Object.hasOwn(useDay.getState().profiles, ME)) {
      return;
    }

    // "block:morning:2027-01-04"
    const blockId = id.split(':', 2).at(1) ?? '';

    navigation.reset({
      routes: [
        {
          name: 'Tabs',
          state: { routes: [{ name: 'Today', params: { blockId } }] },
        },
      ],
    });
  });
