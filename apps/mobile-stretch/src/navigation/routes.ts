import {
  type NavigatorScreenParams,
  type StaticScreenProps,
  useNavigation,
} from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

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
  Lapse: undefined;
  Legal: { page: 'privacy' | 'terms' };
  Memory: { entryId: string };
  Offer: { trigger: 'feature' | 'onboarding' | 'recap' };
  Pace: undefined;
  /** The week is its Monday. */
  Recap: { week: string };
  Reflect: { entryId: string };
  Reminder: undefined;
  ReminderTime: undefined;
  Reward: { entryId: string };
  Search: undefined;
  /** Missing from production builds, like `TestMenu`. */
  Services: undefined;
  SignIn: undefined;
  Tabs: NavigatorScreenParams<TabRoutes> | undefined;
  TestMenu: undefined;
  Welcome: undefined;
};

/** The props of a screen that opens with parameters. */
export type ScreenProperties<Name extends keyof Routes> = StaticScreenProps<
  Routes[Name]
>;

export type TabRoutes = {
  Memories: undefined;
  Today: undefined;
  You: undefined;
};

export const useAppNavigation = () =>
  useNavigation<NativeStackNavigationProp<Routes>>();
