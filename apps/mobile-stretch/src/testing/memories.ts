import { Directory, File, Paths } from 'expo-file-system';
import { challenges } from '@/challenges/library';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { type Category, type Entry, type Rating } from '@/types';
import { pictures } from './pictures';

/** Newest first. A challenge without a note was finished without one. */
const written: [challengeId: string, note?: string][] = [
  [
    'reflective-001',
    'Grandpa’s hat on the chair, the dog asking for toast, and rain just starting.',
  ],
  [
    'creative-002',
    'I forgot the mail slot. Nine years of using that door, and I forgot the mail slot.',
  ],
  ['mindful-010', 'She breathes right before the word “home,” every time.'],
  [
    'social-006',
    'Dana and I are “Late to Everything.” Her tagline: “They missed the first half.”',
  ],
  [
    'adventurous-002',
    'Radio from Iceland. One host laughed for a full minute.',
  ],
  ['reflective-007', 'Cardamom. My aunt’s kitchen, the yellow curtains.'],
  [
    'creative-013',
    '“Barely lights the path. Gone for days at a time. One star.”',
  ],
  ['mindful-006'],
  ['social-003', 'My brother is now “Answers on the First Ring.”'],
  [
    'adventurous-008',
    'The hallway got longer, and I could hear the kitchen clock from the couch.',
  ],
  ['reflective-004', 'I sat on the third stair. Always the third stair.'],
  ['creative-007', '“Step 4: find the lid.” One slice of toast left over.'],
  ['mindful-003', 'The plant has a much bigger shadow than I expected.'],
  ['social-012', 'A fox, a borrowed ladder, the moon. Mei wants part two.'],
  ['adventurous-010'],
  ['reflective-012', 'Bike. Creek. Ask for a dog again.'],
  ['creative-010', 'A tiny foil couch, for the week I finally sat down.'],
  ['mindful-014', 'Keys, a receipt, a chestnut I picked up in October.'],
  [
    'social-008',
    'Told Sam well done on his driving test. He passed it eleven years ago.',
  ],
  ['adventurous-006', 'Pear and sharp cheddar. Why did nobody tell me?'],
  ['reflective-010'],
  ['creative-004', 'Mug, bowl, pan. It’s nearly the start of a song.'],
  ['mindful-008', 'The fridge hums a B flat. We held it together.'],
  ['social-005', 'Six in the evening, when the kitchen turns gold.'],
  ['adventurous-004', 'Soup. It turns out my left hand cannot do soup.'],
  ['reflective-003', 'Paprika, from the week we moved in.'],
  ['creative-001', '“Lamp, Listening.”'],
  ['mindful-013'],
  ['social-001', 'Priya, on the ladder: “Nobody panic, but I live here now.”'],
  ['adventurous-001', 'The bakery, the river, then a lot of somebody’s corn.'],
];

/** These fit any challenge, for the memories further back. */
const anyNotes = [
  'Took longer than I planned, in a good way.',
  undefined,
  'I almost skipped this one. Glad I didn’t.',
  undefined,
  'Small, but it’s what I remember from today.',
  'Laughed out loud, alone in the kitchen.',
  undefined,
  'I want to try this again with my sister.',
];

const ratings: (Rating | undefined)[] = [4, 3, 5, 4, undefined, 3, 4, 2, 5];
const PHOTO_EVERY = 6;

/** Every fifth memory is social, and those felt longer: something for the insights to find. */
const getRating = (index: number): Rating | undefined => {
  const rating = ratings[index % ratings.length];

  return rating !== undefined && rating < 5 && index % older.length === 3
    ? ((rating + 1) as Rating)
    : rating;
};

const categories: Category[] = [
  'reflective',
  'creative',
  'mindful',
  'social',
  'adventurous',
];

const older = categories.map((category) =>
  challenges.filter(
    (challenge) =>
      challenge.category === category &&
      challenge.comfort < 3 &&
      challenge.seasons === undefined &&
      written.every(([id]) => id !== challenge.id),
  ),
);

const getMemory = (index: number): { challengeId: string; note?: string } => {
  if (index < written.length) {
    const [challengeId, note] = written[index];

    return { challengeId, note };
  }

  const group = older[index % older.length];

  return {
    challengeId: group[Math.floor(index / older.length) % group.length].id,
    note: anyNotes[index % anyNotes.length],
  };
};

const keepPicture = (index: number): string => {
  const folder = new Directory(Paths.document, 'photos');
  const name = `made-up-${index}.jpg`;

  folder.create({ idempotent: true, intermediates: true });
  new File(folder, name).writeSync(pictures[index % pictures.length], {
    encoding: 'base64',
  });

  return name;
};

const getTime = (daysAgo: number, index: number): number => {
  if (daysAgo === 0) {
    return now();
  }

  const date = new Date(now());

  date.setDate(date.getDate() - daysAgo);
  date.setHours(8 + ((index * 5) % 13), (index * 17) % 60, 0, 0);

  return date.getTime();
};

/** Finished challenges on these days, counted back from today, newest first. */
export const makeMemories = (daysAgo: number[]): Entry[] =>
  daysAgo.map((ago, index) => {
    const { challengeId, note } = getMemory(index);
    const time = getTime(ago, index);

    return {
      challengeId,
      day: getDay(time),
      finishedAt: time,
      id: `made-up-${index}`,
      longer: getRating(index),
      note,
      photo: index % PHOTO_EVERY === 1 ? keepPicture(index) : undefined,
      source: index === daysAgo.length - 1 ? 'first' : 'daily',
      status: 'done',
      updatedAt: time,
    };
  });
