import { compareText } from '@/store/compareText';
import { omit } from '@/store/omit';
import { type Entry } from '@/types';

type Said = 'longer' | 'note';

/** Whether a day is still open. A swapped one can be brought back. */
const isOpen = ({ status }: Entry): boolean =>
  status === 'active' || status === 'swapped';

export const hasPhoto = ({ photo, photoElsewhere }: Entry): boolean =>
  photo !== undefined || photoElsewhere === true;

/** When a note or an answer was given. The day's last change, unless it says. */
export const getSaidAt = (entry: Entry, said: Said): number =>
  Math.min(entry[`${said}At`] ?? entry.updatedAt, entry.updatedAt);

/**
What a day is, from what counts most to what counts least. What was done stays
done, whatever happened to an open copy of it. Then the newest change wins. The
rest only decides between changes of the same moment.
*/
const getRank = (entry: Entry): (number | string)[] => [
  isOpen(entry) ? 0 : 1,
  entry.updatedAt,
  entry.deletedAt === undefined ? 0 : 1,
  entry.status,
  entry.challengeId,
  entry.source,
  entry.day,
  entry.journeyId ?? '',
  entry.finishedAt ?? 0,
  entry.easier === undefined ? 0 : Number(entry.easier) + 1,
  Number(hasPhoto(entry)),
  entry.deletedAt ?? 0,
];

const compareValues = (a: number | string, b: number | string): number =>
  typeof a === 'number' ? a - Number(b) : compareText(a, String(b));

const compareRanks = (a: Entry, b: Entry): number => {
  const other = getRank(b);

  return (
    getRank(a)
      .map((mine, index) => compareValues(mine, other[index]))
      .find((order) => order !== 0) ?? 0
  );
};

/** The last time the day was deleted. What was said before it stays gone. */
const getClearedAt = (entry: Entry): number =>
  entry.deletedAt === undefined
    ? (entry.clearedAt ?? -Infinity)
    : entry.updatedAt;

/** The newest thing said since the day was last deleted, and when. */
const pickSaid = (
  copies: Entry[],
  said: Said,
  { clearedAt, updatedAt }: { clearedAt: number; updatedAt: number },
): Partial<Entry> => {
  const best = copies
    .map((copy) => ({ at: getSaidAt(copy, said), value: copy[said] }))
    .filter(({ at, value }) => value !== undefined && at > clearedAt)
    .sort((a, b) => b.at - a.at || compareValues(b.value ?? '', a.value ?? ''))
    .at(0);

  return best
    ? {
        [said]: best.value,
        ...(best.at !== updatedAt && { [`${said}At`]: best.at }),
      }
    : {};
};

/**
Joins two copies of a day. It gives the same day in whatever order copies meet,
and however often. `stretch_join` in the database does the same, and a test
compares the two. What it can't know is where a photo is, which stays out of it.
*/
export const joinEntries = (a: Entry, b: Entry): Entry => {
  const winner = compareRanks(a, b) >= 0 ? a : b;
  const rest = omit(
    winner,
    'clearedAt',
    'longer',
    'longerAt',
    'note',
    'noteAt',
  );

  if (isOpen(winner) || winner.deletedAt !== undefined) {
    return rest;
  }

  const finished = [a, b].filter((copy) => !isOpen(copy));
  const clearedAt = Math.max(...finished.map((copy) => getClearedAt(copy)));
  const times = { clearedAt, updatedAt: winner.updatedAt };

  return {
    ...rest,
    ...(clearedAt !== -Infinity && { clearedAt }),
    ...pickSaid(finished, 'longer', times),
    ...pickSaid(finished, 'note', times),
  };
};

const joinHere = (mine: Entry, theirs: Entry): Entry => {
  const day = joinEntries(mine, theirs);
  // A photo is only on the phone it was added on.
  const photo = day.deletedAt === undefined ? mine.photo : undefined;
  // The account forgets which journey a deleted memory was a day of.
  const journeyId =
    day.journeyId ?? (day.deletedAt === undefined ? undefined : mine.journeyId);

  return {
    ...omit(day, 'photoElsewhere'),
    ...(journeyId !== undefined && { journeyId }),
    photo,
    ...(photo === undefined && hasPhoto(day) && { photoElsewhere: true }),
  };
};

/**
Joins the phone's days with the account's. A finished one wins over an open or
swapped one. Then the newest change wins, and deleting is a change too, but a
note or an answer is never lost to a copy without one.
*/
export const mergeEntries = (local: Entry[], remote: Entry[]): Entry[] => {
  const merged = new Map(local.map((entry) => [entry.id, entry]));

  for (const theirs of remote) {
    const mine = merged.get(theirs.id);

    merged.set(
      theirs.id,
      mine ? joinHere(mine, theirs) : { ...theirs, photo: undefined },
    );
  }

  return merged.values().toArray();
};
