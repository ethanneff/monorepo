const SIMILAR = 0.6;
/** Two easier versions that open with as many of the same words are one idea. */
const OPENING = 6;

const fillers = new Set(
  'a about after all an and any are as at be been before but by can do does each else for from had has have how if in into is it its just like more most no not of off on once one only or other out over so some than that the their them then there these they this those to until up was what when where which while who whose with without would you your'.split(
    ' ',
  ),
);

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

export type Version = {
  id: string;
  isEasier: boolean;
  keywords: Set<string>;
  opening: string;
  plain: string;
};

export const makeVersion = (
  id: string,
  text: string,
  isEasier: boolean,
): Version => {
  const words = getWords(text);

  return {
    id,
    isEasier,
    keywords: getKeywords(words),
    opening: words.slice(0, OPENING).join(' '),
    plain: words.join(' '),
  };
};

export const compare = (version: Version, other: Version): string[] => {
  const { isEasier, keywords, opening, plain } = version;
  const names = `${isEasier ? 'easier ' : ''}text as ${other.isEasier ? 'the easier ' : ''}${other.id}`;

  if (other.plain === plain) {
    return [`same ${names}`];
  }

  return getSimilarity(keywords, other.keywords) >= SIMILAR ||
    (isEasier && other.isEasier && opening === other.opening)
    ? [`nearly the same ${names}`]
    : [];
};
