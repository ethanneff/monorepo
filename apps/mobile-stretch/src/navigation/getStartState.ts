import { useStretch } from '@/store/store';
import { type OnboardingStep } from '@/store/types';
import { type Routes } from './routes';

type Route = {
  [Name in keyof Routes]: { name: Name; params?: Routes[Name] };
}[keyof Routes];

export const onboardingRoutes = [
  { name: 'Welcome', step: 'welcome' },
  { name: 'Interests', step: 'interests' },
  { name: 'Comfort', step: 'comfort' },
  { name: 'Pace', step: 'pace' },
  { name: 'FirstChallenge', step: 'challenge' },
  { name: 'ReminderTime', step: 'reminder' },
  { name: 'Offer', params: { trigger: 'onboarding' }, step: 'offer' },
] as const satisfies (Route & { step: OnboardingStep })[];

/**
The screens someone returns to: their onboarding step with the earlier ones
behind it, or the tabs. After onboarding, `navigation.reset(getStartState())`.
*/
export const getStartState = (): { index: number; routes: Route[] } => {
  const { finishedAt, step } = useStretch.getState().onboarding;

  if (finishedAt !== undefined) {
    return { index: 0, routes: [{ name: 'Tabs' }] };
  }

  const index = onboardingRoutes.findIndex((route) => route.step === step);

  return {
    index,
    routes: onboardingRoutes
      .slice(0, index + 1)
      .map((route): Route =>
        'params' in route
          ? { name: route.name, params: route.params }
          : { name: route.name },
      ),
  };
};
