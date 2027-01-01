import { jest } from '@jest/globals';
import {
  createNavigationContainerRef,
  createStaticNavigation,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { refreshAccess } from '@/access';
import { plusScreens } from '@/navigation/groups/plus';
import { type Routes } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { standIn } from '@/testing/purchases';
import { type StandIn } from '@/testing/types';
import { setTextSize } from '@/ui/testing';
import { Words } from '@/ui/Words';

const makeScreen = (name: string) => {
  const Stub = () => <Words title={`The ${name} screen`} />;

  return Stub;
};

type Start = {
  [Name in keyof Routes]: { name: Name; params?: Routes[Name] };
}[keyof Routes];

/** Lets answers arrive and short animations end. Needs fake timers. */
export const settle = async (milliseconds = 500): Promise<void> => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(milliseconds);
  });
};

export const press = async (name: string): Promise<void> => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await settle();
};

export const pressRadio = async (name: string): Promise<void> => {
  await fireEvent.press(screen.getByRole('radio', { name }));
  await settle();
};

export const setStore = async (state: StandIn): Promise<void> => {
  standIn.set(state);
  await refreshAccess();
};

/** A phone nobody used yet, before each test. */
export const startOver = async (): Promise<void> => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  setTextSize(1);
  useStretch.getState().actions.removeAll();
  useStretch.getState().actions.setStatistics(true);
  await setStore('free');
};

/** Opens the Oddquest+ screens with real navigation and stand-ins for the rest. */
export const openScreens = async (routes: Start[]) => {
  const Stack = createNativeStackNavigator({
    screens: {
      ...plusScreens,
      Challenge: makeScreen('Challenge'),
      Insights: makeScreen('Insights'),
      Legal: makeScreen('Legal'),
      Memory: makeScreen('Memory'),
      ReminderTime: makeScreen('ReminderTime'),
      Search: makeScreen('Search'),
      Tabs: makeScreen('Tabs'),
    },
  });
  const Navigation = createStaticNavigation(Stack);
  const navigation = createNavigationContainerRef<Routes>();

  await render(
    <Navigation
      initialState={{ index: routes.length - 1, routes }}
      ref={navigation}
    />,
  );
  await settle();

  return {
    getPath: (): string[] =>
      navigation.getState().routes.map(({ name }) => name),
    getRoute: () => navigation.getCurrentRoute(),
    goBack: async (): Promise<void> => {
      await act(() => {
        navigation.goBack();
      });
      await settle();
    },
  };
};

export const openOffer = (parameters?: Routes['Offer']) =>
  openScreens([
    { name: 'Tabs' },
    { name: 'Offer', params: parameters ?? { trigger: 'feature' } },
  ]);

/** The offer as the last step of onboarding. */
export const openLastStep = () =>
  openScreens([
    { name: 'ReminderTime' },
    { name: 'Offer', params: { trigger: 'onboarding' } },
  ]);
