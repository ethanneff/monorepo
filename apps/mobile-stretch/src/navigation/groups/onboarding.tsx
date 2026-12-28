import { ComfortScreen } from '@/onboarding/Comfort';
import { FirstChallengeScreen } from '@/onboarding/FirstChallenge';
import { InterestsScreen } from '@/onboarding/Interests';
import { PaceScreen } from '@/onboarding/Pace';
import { Progress, type ProgressStep } from '@/onboarding/Progress';
import { ReminderTimeScreen } from '@/onboarding/ReminderTime';
import { WelcomeScreen } from '@/onboarding/Welcome';

// The page has its own title. The bar holds the back button and the progress.
const makeOptions = (step: ProgressStep) => {
  const StepProgress = () => <Progress step={step} />;

  return {
    headerBackTitle: 'Back',
    headerTitle: StepProgress,
    headerTitleAlign: 'center',
    title: '',
  } as const;
};

export const onboardingScreens = {
  Comfort: { options: makeOptions('comfort'), screen: ComfortScreen },
  FirstChallenge: {
    options: makeOptions('challenge'),
    screen: FirstChallengeScreen,
  },
  Interests: { options: makeOptions('interests'), screen: InterestsScreen },
  Pace: { options: makeOptions('pace'), screen: PaceScreen },
  ReminderTime: {
    options: makeOptions('reminder'),
    screen: ReminderTimeScreen,
  },
  Welcome: { options: { headerShown: false }, screen: WelcomeScreen },
};
