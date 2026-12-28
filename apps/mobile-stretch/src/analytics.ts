import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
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

const DAY = 24 * 60 * 60 * 1000;

const clean = (value: unknown): number | string =>
  typeof value === 'number' ||
  (typeof value === 'string' &&
    (Object.hasOwn(words, value) || getChallenge(value) !== undefined))
    ? value
    : 'unknown';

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
Counts something, unless the person turned usage statistics off. A word that is
not one of the fixed ones is sent as `unknown`, so nothing written can leave.
*/
export const track = <Name extends keyof Events>(
  event: Name,
  properties: Events[Name],
): void => {
  if (!useStretch.getState().settings.statistics) {
    return;
  }

  services.analytics.track(event, {
    ...Object.fromEntries(
      Object.entries(properties)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, clean(value)]),
    ),
    day_number: getDayNumber(),
  });
};

/**
Turns the services' own counting on and off with the person's setting. Call it
before the services start, so an opt-out counts from the first moment.
*/
export const startAnalytics = (): (() => void) => {
  services.analytics.setEnabled(useStretch.getState().settings.statistics);

  return useStretch.subscribe(({ settings }, previous) => {
    if (settings.statistics !== previous.settings.statistics) {
      services.analytics.setEnabled(settings.statistics);
    }
  });
};
