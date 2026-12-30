import { challenges } from '@/challenges/library';
import { isPossible } from '@/challenges/pickPool';
import { type Ability, type Challenge, type Choices } from '@/challenges/types';
import { useStretch } from '@/store/store';
import {
  type Category,
  type Comfort,
  type Entry,
  type Exclusion,
} from '@/types';
import { categories } from '@/ui/categories';

/** For someone without an interest. The ones that need the least come first. */
const defaults: Category[] = [
  'creative',
  'mindful',
  'reflective',
  'social',
  'adventurous',
];

export const levels: { detail: string; level: Comfort; title: string }[] = [
  { detail: 'Small things, close to home', level: 1, title: 'Gentle' },
  { detail: 'A little outside your routine', level: 2, title: 'Curious' },
  { detail: 'Things you’d tell a friend about', level: 3, title: 'Bold' },
];

export const exclusions: { id: Exclusion; title: string }[] = [
  { id: 'strangers', title: 'Talking to strangers' },
  { id: 'physical', title: 'Physical activity' },
  { id: 'spending', title: 'Spending money' },
  { id: 'goingOut', title: 'Going out' },
  { id: 'company', title: 'Needing someone else' },
];

export const abilities: { ability: Ability; detail: string; title: string }[] =
  [
    {
      ability: 'hearing',
      detail: 'Listening for sounds, music, or voices',
      title: 'Hearing',
    },
    {
      ability: 'seeing',
      detail: 'Looking for things, colors, or light',
      title: 'Seeing',
    },
    {
      ability: 'moving',
      detail: 'Walking, stairs, lifting, or using both hands',
      title: 'Moving',
    },
    {
      ability: 'standing',
      detail: 'Staying on your feet for a while',
      title: 'Standing',
    },
  ];

/** Each category's first challenge takes a minute and suits everyone. */
const getFirst = (category: Category): Challenge => {
  const first = challenges.find((challenge) => challenge.category === category);

  if (!first) {
    throw new Error(`There is no ${category} challenge`);
  }

  return first;
};

/** The one-minute challenges to offer, those of the interests first. */
export const getFirsts = ({
  exclusions: left,
  interests,
}: Pick<Choices, 'exclusions' | 'interests'>): Challenge[] =>
  [...new Set([...interests, ...defaults])]
    .map((category) => getFirst(category))
    .filter(
      ({ needs = [] }) =>
        !left.includes('company') || !needs.includes('company'),
    );

export const findFirstEntry = (
  entries: Record<string, Entry>,
): Entry | undefined =>
  Object.values(entries).find(({ source }) => source === 'first');

/** After the interests change, a waiting challenge follows them. */
export const followInterests = (): void => {
  const { actions, choices, entries } = useStretch.getState();
  const entry = findFirstEntry(entries);
  const isChosen = choices.interests.some(
    (category) => getFirst(category).id === entry?.challengeId,
  );

  if (entry && !isChosen && choices.interests.length > 0) {
    actions.startFirst(getFirsts(choices)[0].id);
  }
};

/** After Comfort, a waiting challenge that needs what was left out is changed. */
export const followExclusions = (): void => {
  const { actions, choices, entries } = useStretch.getState();
  const entry = findFirstEntry(entries);
  const firsts = getFirsts(choices);
  const fits = firsts.some(({ id }) => id === entry?.challengeId);

  if (entry && !fits) {
    actions.startFirst(firsts[0].id);
  }
};

/** A challenge these choices could bring, the interests first. */
export const getExample = (choices: Choices): Challenge | undefined => {
  const { comfort, interests } = choices;
  const fitting = challenges.filter(
    (challenge) =>
      challenge.comfort === comfort &&
      challenge.arrival === undefined &&
      challenge.seasons === undefined &&
      challenge.id !== getFirst(challenge.category).id &&
      isPossible(challenge, choices),
  );

  return (
    fitting.find(({ category }) => category === interests[0]) ?? fitting.at(0)
  );
};

const join = (words: string[], last = 'and'): string =>
  words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} ${last} ${words.at(-1)}`;

/** What the choices change from now on, in the person's own terms. */
export const describeChoices = ({
  comfort,
  exclusions: left,
  hard = [],
  interests,
}: Choices): string => {
  const level = levels
    .find((item) => item.level === comfort)
    ?.title.toLowerCase();
  const kinds = join(
    interests.map((category) => categories[category].title.toLowerCase()),
  );
  const without = join(
    exclusions
      .filter(({ id }) => left.includes(id))
      .map(({ title }) => title.toLowerCase()),
  );
  const needs = join(
    abilities
      .filter(({ ability }) => hard.includes(ability))
      .map(({ title }) => title.toLowerCase()),
    'or',
  );

  const often = kinds === '' ? '' : `, often ${kinds}`;
  // The picker does this, so nobody wonders whether it heard them.
  const gentler = comfort === 1 ? '' : ', sometimes gentler';

  return [
    `Next come ${level} challenges${often}${gentler}.`,
    without === '' ? '' : `We’ll leave out ${without}.`,
    needs === ''
      ? ''
      : `Anything that needs ${needs} gets changed or left out.`,
  ]
    .filter((sentence) => sentence !== '')
    .join(' ');
};
