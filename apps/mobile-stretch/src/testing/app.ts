import type * as Kit from '@testing-library/react-native/pure';
import { jest } from '@jest/globals';
import { type AppStateStatus } from 'react-native';
import {
  clearElsewhere,
  getPhone,
  isOnline,
  makeMMKV,
  makeReminders,
  type Phone,
  unloadCode,
} from './phones';
import { type ScenarioName, type StandIn } from './types';

/** The whole app while it is open, and what the phone does around it. */
type App = {
  alerts: Parameters<ReactNative['Alert']['alert']>[];
  /** What listens for the app coming to the front. */
  fronts: Set<(state: AppStateStatus) => void>;
  kit: typeof Kit;
  phone: Phone;
  standIn: { set: (state: StandIn) => void };
  tapReminder: (id: string) => void;
};

type Connection = (state: { isConnected: boolean }) => void;

type ReactNative = typeof import('react-native');

const realFetch = globalThis.fetch;
const session: { app?: App; ids: number; run: number } = { ids: 0, run: 0 };

/** What listens for the connection coming and going. */
export const connections = new Set<Connection>();

/** What the app sent to analytics and to the error reports. */
export const sent: { errors: unknown[]; events: unknown[][] } = {
  errors: [],
  events: [],
};

export const getApp = (): App => {
  if (!session.app) {
    throw new Error('Stretch is closed');
  }

  return session.app;
};

/** Lets answers arrive and animations end. */
export const wait = async (milliseconds = 1000): Promise<void> => {
  await getApp().kit.act(async () => {
    await jest.advanceTimersByTimeAsync(milliseconds);
  });
};

const makeServices = (
  phone: Phone,
  isRunning: () => boolean,
  listen: Parameters<typeof makeReminders>[1],
) => {
  const { createServices } =
    jest.requireActual<typeof import('@shared/services')>('@shared/services');
  const { supabaseAuth } = jest.requireActual<
    typeof import('@shared/services/supabase')
  >('@shared/services/supabase');
  const { supabase } =
    jest.requireActual<typeof import('@/data/client')>('@/data/client');
  const { standIn } =
    jest.requireActual<typeof import('./purchases')>('./purchases');
  const count = (...event: unknown[]): void => {
    if (isRunning()) sent.events.push(event);
  };

  return createServices({
    analytics: [{ screen: count, setEnabled: () => undefined, track: count }],
    auth: supabase && supabaseAuth(supabase, 'stretch'),
    errors: [
      {
        capture: (...error) => {
          if (isRunning()) sent.errors.push(...error);
        },
      },
    ],
    purchases: standIn,
    reminders: makeReminders(phone, listen),
  });
};

/** Follows what the phone tells the app, and what the app asks the phone. */
const followPhone = (): Pick<App, 'alerts' | 'fronts'> => {
  const { Alert, Appearance, AppState } =
    jest.requireActual<ReactNative>('react-native');
  const { addEventListener } = jest.requireMock<
    typeof import('@react-native-community/netinfo')
  >('@react-native-community/netinfo');
  const alerts: App['alerts'] = [];
  const fronts: App['fronts'] = new Set();

  jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('light');
  jest.spyOn(Alert, 'alert').mockImplementation((...alert) => {
    alerts.push(alert);
  });
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation(
      (event: string, listener: Parameters<App['fronts']['add']>[0]) => {
        if (event === 'change') fronts.add(listener);

        return { remove: () => fronts.delete(listener) };
      },
    );
  jest.mocked(addEventListener).mockImplementation((listener) => {
    const tell = listener as Connection;

    connections.add(tell);
    // As on a phone, the first call says how it is now.
    tell({ isConnected: isOnline() });

    return () => connections.delete(tell);
  });

  return { alerts, fronts };
};

/** Closes the app at once, as a phone does. It gets no chance to save. */
export const closeApp = async (): Promise<void> => {
  const { app } = session;

  session.app = undefined;
  session.run += 1;
  connections.clear();
  unloadCode();
  await app?.kit.cleanup();
  unloadCode();
  // The stand-in server had taken its place.
  // eslint-disable-next-line unicorn/no-global-object-property-assignment
  globalThis.fetch = realFetch;
};

/**
Opens the app on a phone, and first puts it in a scenario if asked. All of its
code loads again, so nothing is left of the last time but what was saved.
*/
export const openApp = async (
  phone: Phone,
  scenario?: ScenarioName,
): Promise<void> => {
  await closeApp();

  const { run } = session;
  const isRunning = (): boolean => session.run === run;
  const found: { App: () => null; tapReminder: App['tapReminder'] } = {
    App: () => null,
    tapReminder: () => undefined,
  };

  jest.doMock('@expo/metro-runtime', () => ({}));
  jest.doMock('expo', () => ({
    registerRootComponent: (component: () => null) => {
      found.App = component;
    },
  }));
  // The same person gets the same challenges in every run.
  jest.doMock('expo-crypto', () => ({
    randomUUID: () => {
      session.ids += 1;

      return `00000000-0000-4000-8000-${String(session.ids).padStart(12, '0')}`;
    },
  }));
  jest.doMock('expo-file-system', () => phone.files);
  jest.doMock('react-native-mmkv', () => ({
    createMMKV: makeMMKV(phone, isRunning),
  }));
  jest.doMock('../services', () => ({
    services: makeServices(phone, isRunning, (listener) => {
      found.tapReminder = listener;
    }),
  }));

  const kit = jest.requireActual<typeof Kit>(
    '@testing-library/react-native/pure',
  );
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { alerts, fronts } = followPhone();

  jest.requireActual('../../index');

  const { standIn } =
    jest.requireActual<typeof import('./purchases')>('./purchases');
  const { runScenario } =
    jest.requireActual<typeof import('./scenarios')>('./scenarios');

  session.app = {
    alerts,
    fronts,
    kit,
    phone,
    standIn,
    tapReminder: (id) => {
      found.tapReminder(id);
    },
  };

  if (scenario) {
    await runScenario(scenario);
  }

  await kit.render(createElement(found.App));
  await wait(5000);
};

/** Starts with an empty server, nobody's plan, and one new phone. */
export const startWalk = (time: string): Phone => {
  jest.useFakeTimers({
    // The database client reads its answers with these.
    doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'],
    now: new Date(time),
  });
  Object.assign(process.env, {
    EXPO_PUBLIC_STAND_IN_STORE: 'true',
    // It would start the fake clock again each time it loads.
    RNTL_SKIP_AUTO_DETECT_FAKE_TIMERS: 'true',
  });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  clearElsewhere();
  session.ids = 0;
  sent.errors = [];
  sent.events = [];

  return getPhone();
};

export const endWalk = async (): Promise<void> => {
  await closeApp();
  delete process.env.EXPO_PUBLIC_STAND_IN_STORE;
  delete process.env.RNTL_SKIP_AUTO_DETECT_FAKE_TIMERS;
  jest.useRealTimers();
};
