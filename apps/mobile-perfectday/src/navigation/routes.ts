import {
  type NavigatorScreenParams,
  type StaticScreenProps,
  useNavigation,
} from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

/** Every screen, with what it needs to open. */
export type Routes = {
  Block: { blockId: string };
  DeleteAll: undefined;
  Done: { blockId: string };
  EditBlock: { blockId: string };
  /** Without a step it makes a new one. */
  EditStep: { blockId: string; stepId?: string };
  FirstVisit: undefined;
  History: { blockId: string };
  Library: undefined;
  MakeBlock: undefined;
  NextBlock: undefined;
  PastDay: { day: string };
  /** The block that is about to start, if that is why it opens. */
  Plus: undefined | { id: string };
  ReadyBlock: { id: string };
  Review: { week: string };
  ReviewBlock: { blockId: string; week: string };
  SignIn: undefined;
  Tabs: NavigatorScreenParams<TabRoutes> | undefined;
};

/** The props of a screen that opens with parameters. */
export type ScreenProperties<Name extends keyof Routes> = StaticScreenProps<
  Routes[Name]
>;

export type TabRoutes = {
  'My day': undefined;
  Progress: undefined;
  /** A reminder's block, which is shown first. */
  Today: undefined | { blockId: string };
  You: undefined;
};

export const useAppNavigation = () =>
  useNavigation<NativeStackNavigationProp<Routes>>();
