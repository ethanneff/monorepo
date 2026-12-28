import { getChallenge } from '@/challenges/library';
import { type Entry } from '@/types';

const FIRST_ACCENT = 0x03_00;
const LAST_ACCENT = 0x03_6f;

const isAccent = (letter: string): boolean => {
  const code = letter.codePointAt(0) ?? 0;

  return code >= FIRST_ACCENT && code <= LAST_ACCENT;
};

/** Lower case without accents, so "cafe" finds "Café". */
const simplify = (text: string): string => {
  let simple = '';

  for (const letter of text.normalize('NFD')) {
    if (!isAccent(letter)) simple += letter;
  }

  return simple.toLowerCase();
};

const getText = ({ challengeId, day, note = '' }: Entry): string => {
  const challenge = getChallenge(challengeId);
  const date = new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    dateStyle: 'full',
    timeZone: 'UTC',
  });

  return simplify(
    [note, challenge?.text, challenge?.category, date].join('\n'),
  );
};

/** Memories that hold every word of the search, in the order they came. */
export const findMemories = (entries: Entry[], query: string): Entry[] => {
  const words = simplify(query)
    .split(' ')
    .filter((word) => word !== '');

  if (words.length === 0) {
    return [];
  }

  return entries.filter((entry) => {
    const text = getText(entry);

    return words.every((word) => text.includes(word));
  });
};
