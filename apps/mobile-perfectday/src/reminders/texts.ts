import { type Need } from '@/library/types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** What the pet says in a reminder. None of them blames anyone. */
const needs: Record<Need, readonly string[]> = {
  air: [
    'wants fresh air',
    'is looking out of the window',
    'has been still for a while',
    'could use a short walk',
    'sees some light outside',
  ],
  food: [
    'is hungry',
    'smells something good',
    'wonders what’s cooking',
    'would love something green',
    'is at the table already',
  ],
  friends: [
    'wants company',
    'is thinking of someone',
    'would love to hear a voice',
    'has time for a hello',
    'is waiting by the door',
  ],
  home: [
    'wants a cozy nest',
    'is ready to tidy a little',
    'found a few crumbs',
    'likes a clear table',
    'wants to make it nice',
  ],
  play: [
    'wants to play',
    'has a spare minute for you',
    'is ready when you are',
    'saved you a spot',
    'is up for something small',
  ],
  quiet: [
    'wants a quiet minute',
    'is ready to think',
    'likes one thing at a time',
    'has a clear head',
    'is sitting down with you',
  ],
  rest: [
    'is getting sleepy',
    'dimmed the lights',
    'had a full day',
    'is ready for a calm end',
    'is yawning',
  ],
  wash: [
    'wants a wash',
    'feels a little sticky',
    'had a long day too',
    'is waiting by the sink',
    'is ready to wind down',
  ],
  water: [
    'is thirsty',
    'is awake and looking for you',
    'could use some light',
    'is stretching its petals',
    'is ready for a small start',
  ],
};

const plain = ['Time for', 'Next up:', 'Two minutes for', 'Ready for'] as const;

// The words follow the date alone, so planning again changes nothing.
const pick = <Item>(items: readonly Item[], day: string): Item =>
  items[(Date.parse(day) / DAY_MS) % items.length];

/** The words of a day's reminder, which change from day to day. */
export const sayReminder = ({
  block,
  day,
  need,
  petName,
}: {
  block: string;
  day: string;
  need: Need;
  petName?: string;
}): string =>
  petName === undefined
    ? `${pick(plain, day)} ${block}`
    : `${petName} ${pick(needs[need], day)}`;
