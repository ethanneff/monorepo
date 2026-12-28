import {
  type NavigatorScreenParams,
  type StaticScreenProps,
  useNavigation,
} from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

/** What Stretch+ opens, for an offer that names the one someone tapped. */
export type Feature =
  'extras' | 'insights' | 'journeys' | 'memories' | 'search' | 'swaps';

/** Every screen, with what it needs to open. */
export type Routes = {
  Account: undefined;
  Appearance: undefined;
  Challenge: { entryId: string };
  Choices: undefined;
  Comfort: undefined;
  DeleteAccount: undefined;
  Export: undefined;
  Extras: undefined;
  FirstChallenge: undefined;
  /** Missing from production builds, like `TestMenu`. */
  Gallery: undefined | { example?: 'challenge' | 'reward' | 'step' };
  Insights: undefined;
  Interests: undefined;
  Journeys: undefined;
  /** `useLapseQuestion` opens it, and knows if a free trial ended. */
  Lapse: undefined | { wasTrial?: boolean };
  Legal: { page: 'privacy' | 'terms' };
  Memory: { entryId: string };
  Offer: { feature?: Feature; trigger: 'feature' | 'onboarding' | 'recap' };
  Pace: undefined;
  /** The week is its Monday. With `share` it opens the picture to send. */
  Recap: { step?: 'share'; week: string };
  Reflect: { entryId: string };
  Reminder: undefined;
  ReminderTime: undefined;
  Reward: { entryId: string };
  Search: undefined;
  /** Missing from production builds, like `TestMenu`. */
  Services: undefined;
  SignIn: undefined;
  SignOut: undefined;
  Tabs: NavigatorScreenParams<TabRoutes> | undefined;
  TestMenu: undefined;
  /** What the free trial gave so far, what comes next, and how to cancel. */
  TrialGains: undefined;
  Welcome: undefined;
};

/** The props of a screen that opens with parameters. */
export type ScreenProperties<Name extends keyof Routes> = StaticScreenProps<
  Routes[Name]
>;

export type TabRoutes = {
  Memories: undefined;
  Today: undefined;
  /** With `plan` it opens at Stretch+. */
  You: undefined | { section?: 'plan' };
};

export const useAppNavigation = () =>
  useNavigation<NativeStackNavigationProp<Routes>>();
