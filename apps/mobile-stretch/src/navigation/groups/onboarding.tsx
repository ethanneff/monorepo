import { ComfortScreen } from '@/onboarding/Comfort';
import { FirstChallengeScreen } from '@/onboarding/FirstChallenge';
import { InterestsScreen } from '@/onboarding/Interests';
import { PaceScreen } from '@/onboarding/Pace';
import { ReminderTimeScreen } from '@/onboarding/ReminderTime';
import { WelcomeScreen } from '@/onboarding/Welcome';

const options = { headerShown: false };

export const onboardingScreens = {
  Comfort: { options, screen: ComfortScreen },
  FirstChallenge: { options, screen: FirstChallengeScreen },
  Interests: { options, screen: InterestsScreen },
  Pace: { options, screen: PaceScreen },
  ReminderTime: { options, screen: ReminderTimeScreen },
  Welcome: { options, screen: WelcomeScreen },
};
