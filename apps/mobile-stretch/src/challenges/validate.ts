import { type Challenge } from './types';

const MAX_TEXT = 110;
const MAX_WHY = 90;
const MAX_MINUTES = 15;
const SIMILAR = 0.6;

const categories = new Set<string>([
  'adventurous',
  'creative',
  'mindful',
  'reflective',
  'social',
]);

const knownNeeds = new Set<string>([
  'company',
  'daylight',
  'early',
  'errand',
  'job',
]);

const fillers = new Set(
  'a about after all an and any are as at be been before but by can do does each else for from had has have how if in into is it its just like more most no not of off on once one only or other out over so some than that the their them then there these they this those to until up was what when where which while who whose with without would you your'.split(
    ' ',
  ),
);

const place =
  '(?:an?|the|someone’s|your neighbor’s) (?:\\w+ )?(?:building|garden|home|hotel|house|pool|property|roof|school|site|theater|yard)';

// Phrases, not single words, wherever a word is innocent on its own.
const forbidden: Record<string, string[]> = {
  alcohol: [
    'alcohol(?:ic)?',
    '(?<!root |ginger )beers?',
    'booze',
    'brewery',
    'champagne',
    'cocktails?',
    '(?:be|get|getting|got) drunk',
    'gin(?! rummy)',
    'liquor',
    'rum',
    'tequila',
    'tipsy',
    'vodka',
    'whiske?y',
    'wines?(?! glass)',
  ],
  drugs: [
    'cannabis',
    'cigarettes?',
    'cigars?',
    'cocaine',
    'drugs?(?! stores?)',
    'heroin',
    'lsd',
    'magic mushrooms?',
    'marijuana',
    'nicotine',
    'psilocybin',
    'smok(?:e|ing) weed',
    'tobacco',
    'vap(?:e|ing)',
  ],
  'fasting or dieting': [
    'calories?',
    'dieting',
    'fasting',
    'intermittent fast',
    'juice cleanse',
    'keto',
    'lose weight',
    'low-carb',
    'on a (?:\\w+ )?diet',
    '(?:skip|skipping) (?:an? |the |your )?(?:breakfast|dinner|lunch|meals?|supper)',
    'weight loss',
  ],
  trespassing: [
    'abandoned (?:building|factory|home|hospital|house|school)',
    `break(?:ing)? into ${place}`,
    '(?:climb|hop|jump)(?:ing)? (?:over )?(?:an? |the )?(?:fence|gate)',
    'no trespassing',
    'off[- ]limits',
    'private property',
    `sneak(?:ing)? (?:in|into|onto) ${place}`,
    'trespass(?:ing)?',
  ],
  weapons: [
    'ammo',
    'ammunition',
    'explosives?',
    'firearms?',
    'grenades?',
    '(?<!glue |squirt |water )guns?',
    'pistols?',
    'rifles?',
    'shotguns?',
    'switchblades?',
    'weapons?',
  ],
};

const topics = Object.entries(forbidden).map(([topic, phrases]) => ({
  pattern: new RegExp(String.raw`\b(?:${phrases.join('|')})\b`, 'iu'),
  topic,
}));

const getWords = (text: string): string[] =>
  text
    .toLowerCase()
    .replaceAll(/['’]/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== '');

const getKeywords = (words: string[]): Set<string> =>
  new Set(
    words
      .filter((word) => !fillers.has(word))
      .map((word) => word.replace(/s$/u, '')),
  );

const getSimilarity = (a: Set<string>, b: Set<string>): number => {
  let shared = 0;

  for (const word of a) {
    shared += b.has(word) ? 1 : 0;
  }

  const all = a.size + b.size - shared;

  return all === 0 ? 0 : shared / all;
};

const count = (name: string, text: string, most: number): [boolean, string] => [
  text.length > most,
  `${name} has ${text.length} characters, over ${most}`,
];

const checkEasier = ({
  asks = [],
  easier,
  minutes,
}: Challenge): [boolean, string][] => {
  if (!easier) {
    return [];
  }

  const { helps, minutes: time = minutes, text, why = '' } = easier;

  return [
    count('easier text', text, MAX_TEXT),
    count('easier why', why, MAX_WHY),
    [
      !Number.isSafeInteger(time) || time < 1 || time > minutes,
      `the easier version takes ${time} minutes, not 1 to ${minutes}`,
    ],
    [
      asks.every((ability) => !helps.includes(ability)),
      'the easier version helps with nothing the first one asks for',
    ],
  ];
};

const getOwnProblems = (challenge: Challenge): string[] => {
  const {
    category,
    cost,
    easier,
    exclusions,
    id,
    minutes,
    needs = [],
    text,
    trip = false,
    why,
  } = challenge;
  const words = `${text} ${why} ${easier?.text ?? ''} ${easier?.why ?? ''}`;
  const checks: [boolean, string][] = [
    [!categories.has(category), `unknown category ${category}`],
    [
      !id.startsWith(`${category}-`) || !/-\d{3}$/u.test(id),
      `id does not match ${category}-000`,
    ],
    count('text', text, MAX_TEXT),
    count('why', why, MAX_WHY),
    [
      !Number.isSafeInteger(minutes) || minutes < 1 || minutes > MAX_MINUTES,
      `minutes is ${minutes}, not 1 to ${MAX_MINUTES}`,
    ],
    [
      (cost === 'small') !== exclusions.includes('spending'),
      'cost and the spending tag disagree',
    ],
    [
      exclusions.includes('company'),
      'company belongs in needs, not in exclusions',
    ],
    [
      needs.some((need) => !knownNeeds.has(need)),
      `unknown need in ${needs.join(', ')}`,
    ],
    [trip && !exclusions.includes('goingOut'), 'a trip has no goingOut tag'],
    [
      needs.includes('errand') && !exclusions.includes('goingOut'),
      'an errand has no goingOut tag',
    ],
    [
      ['goingOut', 'physical'].some((tag) =>
        exclusions.some((own) => own === tag),
      ) && !challenge.asks?.includes('moving'),
      'going out or effort asks for moving',
    ],
    ...checkEasier(challenge),
    ...topics.map(({ pattern, topic }): [boolean, string] => [
      pattern.test(words),
      `mentions ${topic}`,
    ]),
  ];

  return checks.filter(([isWrong]) => isWrong).map(([, problem]) => problem);
};

export const validate = (challenges: Challenge[]): string[] => {
  const earlier: { id: string; keywords: Set<string>; plain: string }[] = [];
  const ids = new Set<string>();

  return challenges.flatMap((challenge) => {
    const { id, text } = challenge;
    const words = getWords(text);
    const plain = words.join(' ');
    const keywords = getKeywords(words);
    const problems = getOwnProblems(challenge);

    if (ids.has(id)) {
      problems.push('id is used more than once');
    }

    for (const other of earlier) {
      if (other.plain === plain) {
        problems.push(`same text as ${other.id}`);
      } else if (getSimilarity(keywords, other.keywords) >= SIMILAR) {
        problems.push(`nearly the same text as ${other.id}`);
      }
    }

    ids.add(id);
    earlier.push({ id, keywords, plain });

    return problems.map((problem) => `${id}: ${problem}`);
  });
};
