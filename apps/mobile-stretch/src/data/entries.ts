import { type Entry } from '@/types';

/**
Joins two phones' entries. The newest change of each wins, and deleting is a
change too. When the times are equal the account's wins, so all phones agree.
*/
export const mergeEntries = (local: Entry[], remote: Entry[]): Entry[] => {
  const merged = new Map(local.map((entry) => [entry.id, entry]));

  for (const theirs of remote) {
    const mine = merged.get(theirs.id);

    if (mine && mine.updatedAt > theirs.updatedAt) {
      continue;
    }

    const { photoElsewhere, ...entry } = theirs;

    // A photo is only on the phone it was added on.
    merged.set(theirs.id, {
      ...entry,
      photo: mine?.photo,
      ...(photoElsewhere && !mine?.photo && { photoElsewhere }),
    });
  }

  return merged.values().toArray();
};
