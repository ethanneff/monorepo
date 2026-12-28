import { type IconName } from '@shared/components';
import { getChallenge } from '@/challenges/library';
import { type Feature, type Routes } from '@/navigation/routes';
import { addDays, getWeekStart } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { getRecap } from '@/rules/recap';
import { type StretchState } from '@/store/types';
import { type Category, type Entry } from '@/types';
import { joinWords } from './joinWords';

export type Benefit = { feature: Listed; icon: IconName; text: string };

type Input = {
  feature?: Feature;
  state: Pick<StretchState, 'choices' | 'entries' | 'paces' | 'recapWeek'>;
  today: string;
  trigger: Routes['Offer']['trigger'];
};

/** Search comes with all memories, and more swaps with extra challenges. */
type Listed = Exclude<Feature, 'search' | 'swaps'>;

const DAYS_FREE = 30;
const MOST_NAMED = 3;
const WEEK = 7;
const NOTHING_YET = 'There’s more to explore';

const benefits: Record<Listed, Benefit> = {
  extras: {
    feature: 'extras',
    icon: 'plus-circle-outline',
    text: 'Up to three extra challenges a day',
  },
  insights: {
    feature: 'insights',
    icon: 'chart-line',
    text: 'See which days feel longest to you',
  },
  journeys: {
    feature: 'journeys',
    icon: 'map-marker-path',
    text: 'All three 30-day journeys',
  },
  memories: {
    feature: 'memories',
    icon: 'image-multiple-outline',
    text: 'All your memories, with search',
  },
};

const PART = 'This is part of Stretch+.';

const tapped: Record<Feature, { first: Listed; lead: string; title: string }> =
  {
    extras: { first: 'extras', lead: PART, title: 'Extra challenges' },
    insights: { first: 'insights', lead: PART, title: 'Your insights' },
    journeys: { first: 'journeys', lead: PART, title: 'All three journeys' },
    memories: {
      first: 'memories',
      lead: `${PART} On the free plan, nothing is deleted.`,
      title: 'All your memories',
    },
    search: { first: 'memories', lead: PART, title: 'Search your memories' },
    swaps: { first: 'extras', lead: PART, title: 'More swaps' },
  };

/** The four benefits, with the one that fits best first and in its own words. */
const list = (first: Listed, own: Partial<Benefit> = {}): Benefit[] => [
  { ...benefits[first], ...own },
  ...Object.values(benefits).filter(({ feature }) => feature !== first),
];

const getExtrasText = (interests: Category[]): string =>
  interests.length === 0 || interests.length > MOST_NAMED
    ? 'Up to three extras a day, of any kind'
    : `Up to three ${joinWords(interests, 'or')} extras a day`;

/** The benefit in words of its own, for what someone tapped. */
const getOwn = (
  feature: Feature,
  done: Entry[],
  today: string,
): Partial<Benefit> | undefined => {
  if (feature === 'swaps') {
    return {
      icon: 'shuffle-variant',
      text: 'Three swaps a day instead of one',
    };
  }

  const hasOlder = done.some(({ day }) => day <= addDays(today, -DAYS_FREE));

  return hasOlder && (feature === 'memories' || feature === 'search')
    ? { text: `All ${done.length} of your memories, with search` }
    : undefined;
};

const getWeekName = (week: string, today: string): string => {
  const thisWeek = getWeekStart(today);

  if (week === thisWeek) {
    return 'this week';
  }

  return week === addDays(thisWeek, -WEEK) ? 'last week' : 'that week';
};

const getWeekTitle = (days: number, when: string): string => {
  if (days === 0) {
    return NOTHING_YET;
  }

  if (days >= WEEK) {
    return `Something new every day ${when}`;
  }

  return days === 1
    ? `Something new on one day ${when}`
    : `Something new on ${days} days ${when}`;
};

/** What the offer says to this person, for the reason it opened. */
export const getOfferCopy = ({
  feature,
  state: { choices, entries, paces, recapWeek },
  today,
  trigger,
}: Input): { benefits: Benefit[]; lead?: string; title: string } => {
  const done = Object.values(entries).filter(isFinished);

  if (trigger === 'onboarding') {
    const latest = [...done].sort(
      (a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0),
    )[0] as Entry | undefined;
    const category = latest && getChallenge(latest.challengeId)?.category;

    return {
      benefits: list('extras', { text: getExtrasText(choices.interests) }),
      ...(category === undefined
        ? { title: NOTHING_YET }
        : {
            lead: `You started with something ${category}.`,
            title: 'Want more like that?',
          }),
    };
  }

  if (trigger === 'recap') {
    const week = recapWeek ?? addDays(getWeekStart(today), -WEEK);
    const { activeDays } = getRecap({
      entries: done,
      getCategory: (id) => getChallenge(id)?.category,
      paces,
      week,
    });

    return {
      benefits: list('insights'),
      title: getWeekTitle(activeDays, getWeekName(week, today)),
    };
  }

  if (feature === undefined) {
    return { benefits: list('extras'), title: NOTHING_YET };
  }

  const { first, ...words } = tapped[feature];

  return {
    ...words,
    benefits: list(first, getOwn(feature, done, today)),
  };
};
