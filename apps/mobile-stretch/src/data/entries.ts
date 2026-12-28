import { type Entry } from '@/types';

const isOpen = ({ status }: Entry): boolean =>
  status === 'active' || status === 'swapped';

const isMemory = ({ deletedAt, status }: Entry): boolean =>
  status === 'done' && deletedAt === undefined;

/** What was done stays done, whatever happened to an open copy of it later. */
const isWinner = (mine: Entry, theirs: Entry): boolean =>
  (mine.status === 'done' && isOpen(theirs)) ||
  (!(theirs.status === 'done' && isOpen(mine)) &&
    mine.updatedAt > theirs.updatedAt);

const join = (mine: Entry, theirs: Entry): Entry => {
  const isMine = isWinner(mine, theirs);
  const [winner, other] = isMine ? [mine, theirs] : [theirs, mine];
  const areMemories = isMemory(winner) && isMemory(other);
  const longer = winner.longer ?? (areMemories ? other.longer : undefined);
  // An emptied note is `''`, and stays empty.
  const note = winner.note ?? (areMemories ? other.note : undefined);
  const { photoElsewhere, ...rest } = winner;
  // A photo is only on the phone it was added on.
  const photo = winner.deletedAt === undefined ? mine.photo : undefined;
  const isAsTheirs =
    !isMine &&
    longer === theirs.longer &&
    note === theirs.note &&
    (photo === undefined || photoElsewhere === true);

  return {
    ...rest,
    ...(longer !== undefined && { longer }),
    ...(note !== undefined && { note }),
    photo,
    ...(photoElsewhere && !photo && { photoElsewhere }),
    // What the account does not have yet is sent only when its time differs.
    updatedAt: isAsTheirs
      ? theirs.updatedAt
      : Math.max(mine.updatedAt, theirs.updatedAt + 1),
  };
};

/**
Joins two phones' entries. A finished one wins over an open or swapped one. Then
the newest change wins, and deleting is a change too, but a note or an answer is
never lost to a copy without one. When the times are equal the account's wins, so
all phones agree. `stretch_push` in the database follows the same rules.
*/
export const mergeEntries = (local: Entry[], remote: Entry[]): Entry[] => {
  const merged = new Map(local.map((entry) => [entry.id, entry]));

  for (const theirs of remote) {
    const mine = merged.get(theirs.id);

    merged.set(
      theirs.id,
      mine ? join(mine, theirs) : { ...theirs, photo: undefined },
    );
  }

  return merged.values().toArray();
};
