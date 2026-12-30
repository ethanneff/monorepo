import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { config } from '@/config';
import { getDay } from '@/rules/days';
import { services } from '@/services';
import { type Events } from '@/services.types';
import { useStretch } from '@/store/store';

type Fixed<Item> = Item extends unknown
  ? Omit<Required<Item>, 'challenge_id'>
  : never;

type Values<Item> = Item extends unknown ? Item[keyof Item] : never;

type Word = Extract<Values<Fixed<Events[keyof Events]>>, string>;

/**
Every word an event may carry besides the id of a challenge. A property typed as
plain text makes this fail to compile.
*/
const words: string extends Word ? never : Record<Word, true> = {
  adventurous: true,
  broken: true,
  challenge: true,
  challenges: true,
  comfort: true,
  creative: true,
  curious: true,
  daily: true,
  errand: true,
  extra: true,
  extras: true,
  feature: true,
  first: true,
  insights: true,
  interests: true,
  journey: true,
  journeys: true,
  memories: true,
  mindful: true,
  month: true,
  none: true,
  offer: true,
  onboarding: true,
  pace: true,
  price: true,
  recap: true,
  reflective: true,
  reminder: true,
  search: true,
  social: true,
  swaps: true,
  unused: true,
  welcome: true,
  year: true,
};

type Count = {
  event: keyof Events;
  properties: Record<string, number | string>;
};

/** What happened before the person said whether it may be counted. Never saved. */
const held: Count[] = [];

const DAY = 24 * 60 * 60 * 1000;

const clean = (value: unknown): number | string =>
  typeof value === 'number' ||
  (typeof value === 'string' &&
    (Object.hasOwn(words, value) || getChallenge(value) !== undefined))
    ? value
    : 'unknown';

/** Only the app from the stores counts, so our own tests never look like people. */
const canCount = (): boolean => config.environment === 'production';

const setEnabled = (statistics?: boolean): void => {
  services.analytics.setEnabled(statistics === true && canCount());
};

/** Days by the calendar since the first one with anything saved, from 0. */
const getDayNumber = (): number => {
  const { entries, paces } = useStretch.getState();
  const today = getDay(now());
  const [first] = [
    today,
    ...Object.values(entries).map(({ day }) => day),
    ...paces.map(({ day }) => day),
  ].sort((a, b) => a.localeCompare(b));

  // A day alone is read as UTC, where each one is equally long.
  return (Date.parse(today) - Date.parse(first)) / DAY;
};

/**
Counts something once the person said yes to usage statistics. Until they answer
it waits in memory, and after a no it is dropped. A word that is not one of the
fixed ones is sent as `unknown`, so nothing written can leave.
*/
export const track = <Name extends keyof Events>(
  event: Name,
  properties: Events[Name],
): void => {
  const { statistics } = useStretch.getState().settings;

  if (statistics === false || !canCount()) {
    return;
  }

  const count = {
    ...Object.fromEntries(
      Object.entries(properties)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, clean(value)]),
    ),
    day_number: getDayNumber(),
  };

  if (statistics) {
    services.analytics.track(event, count);
  } else {
    held.push({ event, properties: count });
  }
};

/** Forgets what waits for an answer. Call it when everything is deleted. */
export const forgetHeld = (): void => {
  held.length = 0;
};

/**
Turns the services' own counting on and off with the person's setting. Call it
before the services start, so nothing is counted before a yes. An answer that is
gone means someone else can be here now, who is not counted as the last one.
*/
export const startAnalytics = (): (() => void) => {
  // Firebase keeps the last answer on the phone, so a test build has to say no.
  setEnabled(useStretch.getState().settings.statistics);

  return useStretch.subscribe(({ settings }, previous) => {
    const { statistics } = settings;

    // New settings without an answer start over, also when there was none.
    if (statistics === undefined && settings !== previous.settings) {
      forgetHeld();
      services.analytics.forget();

      return;
    }

    if (statistics === previous.settings.statistics) {
      return;
    }

    setEnabled(statistics);

    for (const { event, properties } of held.splice(0)) {
      if (statistics) {
        services.analytics.track(event, properties);
      }
    }
  });
};
