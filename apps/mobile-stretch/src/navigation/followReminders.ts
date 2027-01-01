import { type NavigationContainerRefWithCurrent } from '@react-navigation/native';
import { TRIAL } from '@/reminders/plan';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { type Routes } from './routes';

/**
Opens what a tapped reminder is about, also when the tap started the app: what
the trial gave for the one about its end, with the plan behind it, and today's
challenge for the others.
*/
export const followReminders = (
  navigation: NavigationContainerRefWithCurrent<Routes>,
): (() => void) =>
  services.reminders.onOpen((id) => {
    const { actions, onboarding } = useStretch.getState();

    // Reminders come after the questions, so only the offer can be left.
    if (onboarding.finishedAt === undefined && onboarding.step !== 'offer') {
      return;
    }

    actions.finishOnboarding();
    navigation.reset(
      id === TRIAL
        ? {
            index: 1,
            routes: [
              {
                name: 'Tabs',
                state: {
                  routes: [{ name: 'You', params: { section: 'plan' } }],
                },
              },
              { name: 'TrialGains' },
            ],
          }
        : {
            routes: [{ name: 'Tabs', state: { routes: [{ name: 'Today' }] } }],
          },
    );
  });
