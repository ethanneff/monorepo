import {
  type NavigationContainerRefWithCurrent,
  type NavigationState,
  type PartialState,
} from '@react-navigation/native';
import { Linking } from 'react-native';
import { getAccess } from '@/access';
import { now } from '@/clock';
import { getStartState, onboardingRoutes } from '@/navigation/getStartState';
import { type Routes, type TabRoutes } from '@/navigation/routes';
import { getDay, getWeekStart } from '@/rules/days';
import { selectDone, selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { runScenario } from './scenarios';
import { showProblem } from './showProblem';
import { type ScenarioName, type StandIn } from './types';

type LinkState = PartialState<NavigationState>;

const PREFIX = 'stretch://test';

const stores: Record<StandIn, true> = {
  cancelled: true,
  expired: true,
  failing: true,
  free: true,
  grace: true,
  hold: true,
  offline: true,
  pending: true,
  plus: true,
  refunded: true,
  trial: true,
  trialUsed: true,
};

const names: Record<ScenarioName, true> = {
  ...stores,
  clock: true,
  day1: true,
  day2: true,
  day7: true,
  day14: true,
  day30: true,
  minor: true,
  missedWeek: true,
  new: true,
  realStore: true,
  unverified: true,
  updateOptional: true,
  updateRequired: true,
  year: true,
};

const tabs: Record<keyof TabRoutes, true> = {
  Memories: true,
  Today: true,
  You: true,
};

const isStore = (text: string): text is StandIn => Object.hasOwn(stores, text);
const isName = (text: string): text is ScenarioName =>
  Object.hasOwn(names, text);

const getTodayEntry = (): string =>
  useStretch.getState().actions.openToday(getAccess().isPlus).id;

const getLastEntry = (): string =>
  selectDone(useStretch.getState()).at(0)?.id ?? getTodayEntry();

const nothing = (): undefined => undefined;

/** What each screen opens with, unless the link says otherwise. */
const screens: {
  [
    Name in Exclude<
      keyof Routes,
      | 'Gallery'
      | 'Services'
      | 'Tabs'
      | 'TestMenu'
      | (typeof onboardingRoutes)[number]['name']
    >
  ]: () => Routes[Name];
} & { Offer: () => Routes['Offer'] } = {
  Account: nothing,
  Appearance: nothing,
  Challenge: () => ({ entryId: getTodayEntry() }),
  Choices: nothing,
  DeleteAccount: nothing,
  Export: nothing,
  Extras: nothing,
  Help: nothing,
  Insights: nothing,
  Journeys: nothing,
  Lapse: nothing,
  Legal: () => ({ page: 'terms' }),
  Memory: () => ({ entryId: getLastEntry() }),
  Offer: () => ({ trigger: 'feature' }),
  Recap: () => ({
    week:
      selectRecapDue({ ...useStretch.getState(), recapWeek: '' }, now()) ??
      getWeekStart(getDay(now())),
  }),
  Reflect: () => ({ entryId: getTodayEntry() }),
  Reminder: nothing,
  Reward: () => ({ entryId: getLastEntry() }),
  Search: nothing,
  SignIn: nothing,
  SignOut: nothing,
  TrialGains: nothing,
};

const isScreen = (text: string): text is keyof typeof screens =>
  Object.hasOwn(screens, text);

const isKnown = (open: string): boolean =>
  isScreen(open) ||
  Object.hasOwn(tabs, open) ||
  onboardingRoutes.some(({ name }) => name === open);

const getOpenState = (
  open: string | undefined,
  parameters: Record<string, string>,
): LinkState => {
  const { actions, onboarding } = useStretch.getState();
  const step = onboardingRoutes.find(({ name }) => name === open)?.step;

  if (open === undefined) {
    return getStartState();
  }

  if (step && onboarding.finishedAt === undefined) {
    actions.goToStep(step);

    return getStartState();
  }

  if (Object.hasOwn(tabs, open)) {
    return {
      routes: [
        {
          name: 'Tabs',
          state: { routes: [{ name: open, params: parameters }] },
        },
      ],
    };
  }

  if (!isScreen(open)) {
    throw new Error(`${open} is part of onboarding, so start from new`);
  }

  return {
    index: 1,
    routes: [
      { name: 'Tabs' },
      { name: open, params: { ...screens[open](), ...parameters } },
    ],
  };
};

/** A screen that needs no scenario, over the ones someone comes back to. */
const openOnTop = (route: LinkState['routes'][number]): LinkState => {
  const { routes } = getStartState();

  return { index: routes.length, routes: [...routes, route] };
};

const toNumber = (text = '0'): number => {
  const number = Number(text);

  if (!Number.isSafeInteger(number)) {
    throw new TypeError(`${text} is not a whole number`);
  }

  return number;
};

/** Runs a test link and says where it leads. Other links lead nowhere. */
export const getLinkState = async (
  link: string,
): Promise<LinkState | undefined> => {
  const [path, query = ''] = link.split('?', 2);

  if (path !== PREFIX && !path.startsWith(`${PREFIX}/`)) {
    return undefined;
  }

  const name = path.slice(PREFIX.length + 1);

  if (name === '') {
    return openOnTop({ name: 'TestMenu' });
  }

  const values = Object.fromEntries(
    query
      .split('&')
      .filter((part) => part !== '')
      .map((part) => {
        const [key, value = ''] = part.split('=', 2);

        return [key, decodeURIComponent(value)];
      }),
  ) as Partial<Record<string, string>>;

  if (name === 'gallery') {
    return openOnTop({ name: 'Gallery', params: values });
  }

  const { days, hours, open, seed, store, ...parameters } = values;

  if (!isName(name)) {
    throw new Error(`No scenario is called ${name}`);
  }

  if (store !== undefined && !isStore(store)) {
    throw new Error(`The stand-in store can't be ${store}`);
  }

  if (open !== undefined && !isKnown(open)) {
    throw new Error(`No screen is called ${open}`);
  }

  await runScenario(name, {
    days: toNumber(days),
    hours: toNumber(hours),
    seed: seed === undefined ? undefined : toNumber(seed),
    store,
  });

  return getOpenState(open, parameters as Record<string, string>);
};

export const listenForLinks = (
  navigation: NavigationContainerRefWithCurrent<Routes>,
): (() => void) => {
  const open = async (link?: null | string): Promise<void> => {
    if (!link) {
      return;
    }

    try {
      const state = await getLinkState(link);

      // The page about age takes the place of all others.
      if (state && navigation.isReady()) {
        navigation.reset(state);
      }
    } catch (error) {
      showProblem(error);
    }
  };

  const openFirst = async (): Promise<void> => {
    await open(await Linking.getInitialURL());
  };

  const subscription = Linking.addEventListener('url', ({ url }) => {
    void open(url);
  });

  void openFirst();

  return () => {
    subscription.remove();
  };
};
