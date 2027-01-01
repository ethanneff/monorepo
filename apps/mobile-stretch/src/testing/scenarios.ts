import { refreshAccess } from '@/access';
import { forgetAge, refreshAge } from '@/age/age';
import { now } from '@/clock';
import { addDays, getDay, getWeekStart } from '@/rules/days';
import { getTimesAt } from '@/store/settings';
import { useStretch } from '@/store/store';
import { type StretchState } from '@/store/types';
import { type Rating } from '@/types';
import { forgetUpdate, refreshUpdate } from '@/update/update';
import { setStandInAge } from './age';
import { makeMemories } from './memories';
import { forgetStore, moveClock, resetClock } from './memory';
import { standIn } from './purchases';
import { type ScenarioName, type ScenarioOptions, type StandIn } from './types';
import { setStandInUpdate } from './update';

type Day = {
  /** The days with a memory, newest first. */
  daysAgo: number[];
  /** Last week's recap, and the offer after it, are still to come. */
  isRecapWaiting?: boolean;
  result: { isPlus: boolean; level: number; streak: number };
  store: StandIn;
  title: string;
};

type DayName = Extract<
  ScenarioName,
  'day1' | 'day2' | 'day7' | 'day14' | 'day30' | 'missedWeek' | 'year'
>;

/** Every day between two, with a rest day in every six before this week. */
const between = (last: number, first: number): number[] =>
  Array.from({ length: first - last + 1 }, (_, index) => last + index).filter(
    (ago) => ago < 7 || ago % 6 !== 4,
  );

/** Today's challenge is always still waiting. */
export const scenarios: Record<DayName, Day> = {
  day1: {
    daysAgo: [0],
    result: { isPlus: false, level: 1, streak: 1 },
    store: 'free',
    title: 'Day 1',
  },
  day2: {
    daysAgo: [1],
    result: { isPlus: false, level: 1, streak: 1 },
    store: 'free',
    title: 'Day 2',
  },
  day7: {
    daysAgo: between(1, 6),
    isRecapWaiting: true,
    result: { isPlus: false, level: 2, streak: 6 },
    store: 'free',
    title: 'Day 7',
  },
  day14: {
    daysAgo: between(1, 13),
    result: { isPlus: false, level: 3, streak: 12 },
    store: 'free',
    title: 'Day 14',
  },
  day30: {
    daysAgo: between(1, 29),
    result: { isPlus: false, level: 4, streak: 25 },
    store: 'free',
    title: 'Day 30',
  },
  missedWeek: {
    daysAgo: between(8, 19),
    result: { isPlus: false, level: 3, streak: 0 },
    store: 'free',
    title: 'Back after a missed week',
  },
  year: {
    daysAgo: [...between(1, 99), ...between(110, 364)],
    result: { isPlus: true, level: 15, streak: 84 },
    store: 'plus',
    title: 'A year of memories',
  },
};

/** The starting point, then an answer to each week's recap. */
const makePaces = (first: string, lastWeek: string): StretchState['paces'] => {
  const answers: Rating[] = [3, 4, 3, 2];
  const paces: StretchState['paces'] = [{ day: first, pace: 4 }];

  for (
    let week = getWeekStart(first);
    week <= lastWeek;
    week = addDays(week, 7)
  ) {
    paces.push({
      day: addDays(week, 6),
      pace: answers[(paces.length - 1) % answers.length],
    });
  }

  return paces;
};

const writeDay = ({ daysAgo, isRecapWaiting = false }: Day): void => {
  const entries = makeMemories(daysAgo);
  const [first] = entries.slice(-1);
  const lastWeek = addDays(getWeekStart(getDay(now())), -7);
  const recapWeek = isRecapWaiting ? addDays(lastWeek, -7) : lastWeek;

  useStretch.setState({
    choices: {
      comfort: 2,
      exclusions: [],
      interests: ['creative', 'mindful', 'social'],
    },
    entries: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
    offers: {
      lastShownOn: first.day,
      recapShown: !isRecapWaiting && first.day <= lastWeek,
    },
    onboarding: { finishedAt: first.finishedAt, step: 'offer' },
    paces: makePaces(first.day, recapWeek),
    recapWeek,
    reminder: { hour: 9, minute: 0 },
  });
  useStretch.setState((state) => ({
    changedAt: getTimesAt(state, first.updatedAt),
  }));
};

const startOver = (): void => {
  const { actions, settings } = useStretch.getState();

  actions.removeAll();

  // A scenario is another state of the same person.
  if (settings.statistics !== undefined) {
    actions.setStatistics(settings.statistics);
  }

  resetClock();
};

/** Puts the app in a state at once, without the network. */
export const runScenario = async (
  name: ScenarioName,
  { days = 0, hours = 0, seed, store }: ScenarioOptions = {},
): Promise<void> => {
  switch (name) {
    case 'clock': {
      if (days === 0 && hours === 0) {
        resetClock();
      } else {
        moveClock({ days, hours });
      }

      break;
    }
    case 'day1':
    case 'day2':
    case 'day7':
    case 'day14':
    case 'day30':
    case 'missedWeek':
    case 'year': {
      startOver();
      writeDay(scenarios[name]);
      standIn.set(store ?? scenarios[name].store);
      break;
    }
    case 'minor':
    case 'unverified': {
      forgetAge();
      setStandInAge(name);
      await refreshAge();
      break;
    }
    case 'new': {
      startOver();
      useStretch.setState({ settings: {} });
      standIn.set(store ?? 'free');
      break;
    }
    case 'realStore': {
      forgetStore();
      break;
    }
    case 'updateOptional':
    case 'updateRequired': {
      forgetUpdate();
      setStandInUpdate(name === 'updateRequired' ? 'required' : 'optional');
      await refreshUpdate();
      break;
    }
    default: {
      if (useStretch.getState().onboarding.finishedAt === undefined) {
        writeDay(scenarios.day7);
      }

      standIn.set(name);
    }
  }

  if (seed !== undefined) {
    useStretch.setState({ seed: `seed-${seed}` });
  }

  await refreshAccess();
};
