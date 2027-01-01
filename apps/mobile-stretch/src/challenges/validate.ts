import { type Ability, type Challenge } from './types';
import { compare, makeVersion, type Version } from './validateRepeats';

const MAX_TEXT = 110;
const MAX_WHY = 90;
const MAX_MINUTES = 15;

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

const people =
  '(?:coworkers?|friends?|librarian|neighbors?|person|relatives?|some(?:body|one)|strangers?|workers?)';

/** Asking, telling, or sending something to someone. */
const needsSomeone = new RegExp(
  String.raw`\b(?:ask|call|challenge|email|for|have|help|invite|let|message|send|show|teach|tell|text|thank|to|with) (?:an? |another |one |your )?(?:older )?${people}\b|\b(?:answer|send|sign) (?:a|one|your next) (?:email|message|text)\b`,
  'iu',
);

const amount =
  '(?:an?|couple|few|five|four|half|next|of|one|several|six|the|three|two|whole|\\d+)';

/** Something that goes on for hours. No time the card could show is true of it. */
const lastsHours = new RegExp(
  String.raw`\b(?:all|for|live|spend|(?<!in )the next)(?: ${amount})* hours?\b`,
  'iu',
);

/** Words that always rely on an ability. */
const reliesOn: Record<Ability, RegExp> = {
  hearing: /\b(?:listen|make a sound)\b/iu,
  moving: /\b(?:both hands|fold|stack|tie)\b/iu,
  seeing: /\b(?:photograph|sketch|watch)\b/iu,
  standing: /\b(?:flight of stairs|stand (?:barefoot|still|under))\b/iu,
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

const checkAbilities = ({
  asks = [],
  easier,
  text,
}: Challenge): [boolean, string][] =>
  (Object.keys(reliesOn) as Ability[]).flatMap((ability) => [
    [
      reliesOn[ability].test(text) && !asks.includes(ability),
      `relies on ${ability} without asking for it`,
    ],
    [
      easier !== undefined &&
        easier.helps.includes(ability) &&
        reliesOn[ability].test(easier.text),
      `the easier version relies on ${ability}`,
    ],
  ]);

const checkCompany = ({
  category,
  easier,
  exclusions,
  needs = [],
  text,
}: Challenge): [boolean, string][] => [
  [
    !needs.includes('company') &&
      (category === 'social' ||
        exclusions.includes('strangers') ||
        needsSomeone.test(text) ||
        needsSomeone.test(easier?.text ?? '')),
    'needs someone, but not company',
  ],
];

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
    [
      lastsHours.test(text) || lastsHours.test(easier?.text ?? ''),
      `goes on for hours, not ${minutes} minutes`,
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
    ...checkAbilities(challenge),
    ...checkCompany(challenge),
    ...topics.map(({ pattern, topic }): [boolean, string] => [
      pattern.test(words),
      `mentions ${topic}`,
    ]),
  ];

  return checks.filter(([isWrong]) => isWrong).map(([, problem]) => problem);
};

export const validate = (challenges: Challenge[]): string[] => {
  const earlier: Version[] = [];
  const ids = new Set<string>();

  return challenges.flatMap((challenge) => {
    const { easier, id, text } = challenge;
    // The two versions of one challenge may be alike.
    const versions = [
      makeVersion(id, text, false),
      ...(easier ? [makeVersion(id, easier.text, true)] : []),
    ];
    const problems = [
      ...getOwnProblems(challenge),
      ...(ids.has(id) ? ['id is used more than once'] : []),
      ...versions.flatMap((version) =>
        earlier.flatMap((other) => compare(version, other)),
      ),
    ];

    ids.add(id);
    earlier.push(...versions);

    return problems.map((problem) => `${id}: ${problem}`);
  });
};
