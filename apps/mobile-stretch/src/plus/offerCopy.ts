import { type IconName } from '@shared/components';
import { getChallenge } from '@/challenges/library';
import { getLongestCategory } from '@/challenges/pickLongest';
import { type Feature, type Routes } from '@/navigation/routes';
import { addDays, getWeekStart } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { getFirstFreeDay } from '@/rules/limits';
import { getRecap } from '@/rules/recap';
import { getNearWeek } from '@/rules/weeks';
import { type StretchState } from '@/store/types';
import { type Category, type Entry } from '@/types';
import { icons } from '@/ui/icons';
import { getWaitingDay, type WaitingDay } from './getWaitingDay';
import { joinWords } from './joinWords';

export type Benefit = { feature: Listed; icon: IconName; text: string };

type Copy = { benefits: Benefit[]; lead: string; title: string };

type Input = {
  feature?: Feature;
  state: Pick<
    StretchState,
    'choices' | 'entries' | 'journey' | 'paces' | 'recapWeek' | 'seed'
  >;
  today: string;
  trigger: Routes['Offer']['trigger'];
};

/** Search comes with all memories, and more swaps with extra challenges. */
type Listed = Exclude<Feature, 'search' | 'swaps'>;

const WEEK = 7;
const NOTHING_YET = 'There’s more to explore';
/** More would not fit a sentence, or a line. */
const MOST_NAMED = 2;

const benefits: Record<Listed, Benefit> = {
  extras: {
    feature: 'extras',
    icon: icons.extras,
    text: 'Up to three extra challenges a day',
  },
  insights: {
    feature: 'insights',
    icon: icons.insights,
    text: 'Insights by kind and by month',
  },
  journeys: {
    feature: 'journeys',
    icon: icons.journeys,
    text: 'All three 30-day journeys',
  },
  memories: {
    feature: 'memories',
    icon: icons.memories,
    text: 'All your memories, with search',
  },
};

/** The list of what it opens follows. */
const GET = 'With Oddquest+ you get:';
const PART = 'With Oddquest+ you get this, and more:';

const tapped: Record<Feature, { first: Listed; lead: string; title: string }> =
  {
    extras: { first: 'extras', lead: PART, title: 'Extra challenges' },
    insights: { first: 'insights', lead: PART, title: 'Your insights' },
    journeys: { first: 'journeys', lead: PART, title: 'All three journeys' },
    memories: {
      first: 'memories',
      lead: PART,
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

/** The benefit in words of its own, for what someone tapped and what they made. */
const getOwn = (
  feature: Feature,
  { choices: { interests } }: Input['state'],
  { done, today }: { done: Entry[]; today: string },
): Partial<Benefit> => {
  switch (feature) {
    case 'extras': {
      const longest = getLongestCategory(done);
      const kinds = longest ? [longest] : interests;

      return kinds.length === 0 || kinds.length > MOST_NAMED
        ? {}
        : {
            text: `Up to three extra ${joinWords(kinds, 'or')} challenges a day`,
          };
    }
    case 'insights': {
      const answers = done.filter(({ longer }) => longer !== undefined).length;

      return answers > 1
        ? { text: `What your ${answers} answers say, by kind and by month` }
        : {};
    }
    case 'memories':
    case 'search': {
      const first = getFirstFreeDay(today);

      return done.some(({ day }) => day < first)
        ? { text: `All ${done.length} of your memories, with search` }
        : {};
    }
    case 'swaps': {
      return { icon: icons.swaps, text: 'Three swaps a day instead of one' };
    }
    default: {
      return {};
    }
  }
};

/** The one thing to say first about this person, or nothing yet. */
const describePerson = (
  feature: Feature,
  { choices: { interests } }: Input['state'],
  done: Entry[],
): string | undefined => {
  if (feature !== 'extras' && feature !== 'insights' && feature !== 'swaps') {
    return undefined;
  }

  const longest = getLongestCategory(done);

  if (longest) {
    return `Your ${longest} days feel longest.`;
  }

  // What someone picked says nothing about how their days felt.
  return feature === 'insights' || interests.length === 0
    ? undefined
    : `You picked ${joinWords(interests, 'and')}.`;
};

/** For someone who did the free days of a journey. */
const getWaitingCopy = ({ day, title }: WaitingDay): Copy => ({
  benefits: list('journeys', {
    text: `All of ${title}, and two more`,
  }),
  lead: `You’ve done ${day - 1} days of ${title}. ${PART}`,
  title: `Day ${day} is waiting for you`,
});

/** For someone who only looks at their plan: what they made and like so far. */
const getPlainCopy = (
  state: Input['state'],
  input: { done: Entry[]; today: string },
): Copy => {
  const { done } = input;
  const { interests } = state.choices;
  const longest = getLongestCategory(done);

  if (longest) {
    return {
      benefits: list('extras', getOwn('extras', state, input)),
      lead: `That’s what your own answers say. ${GET}`,
      title: `Your ${longest} days feel longest`,
    };
  }

  if (done.length > 1) {
    const own = getOwn('memories', state, input);

    return {
      benefits: own.text ? list('memories', own) : list('insights'),
      lead: `See what they add up to. ${GET}`,
      title: `You’ve kept ${done.length} memories so far`,
    };
  }

  return {
    benefits: list('extras', getOwn('extras', state, input)),
    ...(interests.length === 0
      ? { lead: GET, title: NOTHING_YET }
      : {
          lead: `You picked ${joinWords(interests, 'and')}. ${GET}`,
          title: 'More of what you like',
        }),
  };
};

/** ", and you like creative things too", for what else someone picked. */
const describeOthers = (category: Category, interests: Category[]): string => {
  const others = interests.filter((interest) => interest !== category);

  return others.length === 0
    ? ''
    : `, and you like ${joinWords(others, 'and')} things too`;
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
  state,
  today,
  trigger,
}: Input): Copy => {
  const { entries, paces, recapWeek } = state;
  const done = Object.values(entries).filter((entry) => isFinished(entry));

  if (trigger === 'onboarding') {
    const latest = [...done].sort(
      (a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0),
    )[0] as Entry | undefined;
    const category = latest && getChallenge(latest.challengeId)?.category;

    return {
      benefits: list('extras', getOwn('extras', state, { done, today })),
      ...(category === undefined
        ? { lead: GET, title: NOTHING_YET }
        : {
            lead: `You started with something ${category}${describeOthers(category, state.choices.interests)}. ${GET}`,
            // A small phone leaves out the sentence above, so this one is about them too.
            title: `Want more ${category} days?`,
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
      lead: GET,
      title: getWeekTitle(
        activeDays,
        (getNearWeek(week, today) ?? 'That week').toLowerCase(),
      ),
    };
  }

  const waiting =
    feature === undefined || feature === 'journeys'
      ? getWaitingDay(state)
      : undefined;

  if (waiting) {
    return getWaitingCopy(waiting);
  }

  if (feature === undefined) {
    return getPlainCopy(state, { done, today });
  }

  const { first, lead, title } = tapped[feature];
  const person = describePerson(feature, state, done);

  return {
    benefits: list(first, getOwn(feature, state, { done, today })),
    lead: person ? `${person} ${lead}` : lead,
    title,
  };
};
