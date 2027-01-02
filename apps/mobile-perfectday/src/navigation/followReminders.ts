import { type NavigationContainerRefWithCurrent } from '@react-navigation/native';
import { TRIAL } from '@/reminders/plan';
import { services } from '@/services';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { type Routes } from './routes';

/**
Opens Today with the block of the reminder, or You for the end of a free time. Also
when the tap started the app.
*/
export const followReminders = (
  navigation: NavigationContainerRefWithCurrent<Routes>,
): (() => void) =>
  services.reminders.onOpen((id) => {
    if (!Object.hasOwn(useDay.getState().profiles, ME)) {
      return;
    }

    // "block:morning:2027-01-04", or "trial:end" for the one about Plus.
    const [kind, blockId] = id.split(':', 2);
    const route =
      `${kind}:` === TRIAL
        ? { name: 'You' as const }
        : { name: 'Today' as const, params: { blockId } };

    navigation.reset({
      routes: [{ name: 'Tabs', state: { routes: [route] } }],
    });
  });
