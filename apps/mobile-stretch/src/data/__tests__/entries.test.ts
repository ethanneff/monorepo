import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { type Entry } from '@/types';
import { mergeEntries } from '../entries';
import { isSameRow, toEntry, toRow } from '../rows';

const make = (changes: Partial<Entry>): Entry =>
  makeEntry('2026-12-28', { id: 'a', ...changes });

describe('mergeEntries', () => {
  it('keeps what only one side has', () => {
    const merged = mergeEntries([make({ id: 'a' })], [make({ id: 'b' })]);

    expect(merged.map(({ id }) => id)).toStrictEqual(['a', 'b']);
  });

  it.each([
    { from: 'the phone', here: 2, note: 'Here', there: 1 },
    { from: 'the account', here: 1, note: 'There', there: 2 },
    { from: 'the account on a tie', here: 1, note: 'There', there: 1 },
  ])('takes the newest change, from $from', ({ here, note, there }) => {
    const [merged] = mergeEntries(
      [make({ note: 'Here', updatedAt: here })],
      [make({ note: 'There', updatedAt: there })],
    );

    expect(merged.note).toBe(note);
  });

  it('counts a deletion as a change, on either side', () => {
    const deleted = make({ deletedAt: 2, updatedAt: 2 });
    const edited = make({ note: 'Edited', updatedAt: 1 });
    const later = make({ note: 'Later', updatedAt: 3 });

    expect(mergeEntries([edited], [deleted])).toMatchObject([deleted]);
    expect(mergeEntries([deleted], [edited])).toMatchObject([deleted]);
    expect(mergeEntries([deleted], [later])[0].deletedAt).toBeUndefined();
  });

  it('keeps which journey a deleted memory was of, which the account forgets', () => {
    const mine = make({ journeyId: 'play', updatedAt: 1 });
    const gone = { ...mine, deletedAt: 2, updatedAt: 2 };
    const theirs = toEntry(toRow(gone));

    expect(theirs.journeyId).toBeUndefined();
    expect(isSameRow(gone, theirs)).toBe(true);
    // On the phone that deleted it, and on one that still had it.
    expect(mergeEntries([gone], [theirs])).toMatchObject([gone]);
    expect(mergeEntries([mine], [theirs])).toMatchObject([gone]);
  });

  it('keeps the photo on this phone', () => {
    const mine = make({ photo: 'a.png' });
    const [merged] = mergeEntries(
      [mine],
      [make({ note: 'There', photo: 'b.png', updatedAt: 1 })],
    );

    expect(merged).toMatchObject({ note: 'There', photo: 'a.png' });
  });

  it.each([
    { here: 1, there: 9 },
    { here: 5, there: 5 },
    { here: 9, there: 1 },
  ])(
    'keeps what was done over a swap, on either side ($here, $there)',
    ({ here, there }) => {
      const done = make({ longer: 4, note: 'Mine' });
      const swapped = make({ status: 'swapped' });

      const [fromHere] = mergeEntries(
        [{ ...done, updatedAt: here }],
        [{ ...swapped, updatedAt: there }],
      );
      const [fromThere] = mergeEntries(
        [{ ...swapped, updatedAt: here }],
        [{ ...done, updatedAt: there }],
      );

      expect(fromHere).toMatchObject({ note: 'Mine', status: 'done' });
      // Its own time stays, so a change made after it still wins.
      expect(fromHere.updatedAt).toBe(here);
      expect(fromThere).toMatchObject({
        note: 'Mine',
        status: 'done',
        updatedAt: there,
      });
    },
  );

  it('keeps a deleted memory deleted, though an open copy is newer', () => {
    const deleted = make({ deletedAt: 1, updatedAt: 1 });
    const open = make({ status: 'active', updatedAt: 5 });

    expect(mergeEntries([open], [deleted])[0].deletedAt).toBe(1);
    expect(mergeEntries([deleted], [open])[0].deletedAt).toBe(1);
  });

  describe('of two finished copies', () => {
    const written = make({ longer: 4, note: 'Written', updatedAt: 1 });
    const bare = make({ updatedAt: 2 });

    it('never drops a note or an answer for a copy without one', () => {
      const [here] = mergeEntries([written], [bare]);
      const [there] = mergeEntries([bare], [written]);

      expect(here).toMatchObject({ longer: 4, note: 'Written' });
      expect(there).toMatchObject({ longer: 4, note: 'Written' });
      expect([here, there].map(({ updatedAt }) => updatedAt)).toStrictEqual([
        2, 2,
      ]);
      expect(here).toMatchObject({ longerAt: 1, noteAt: 1 });
    });

    it('keeps a note empty that someone emptied', () => {
      const emptied = make({ note: '', updatedAt: 2 });

      expect(mergeEntries([written], [emptied])[0].note).toBe('');
      expect(mergeEntries([emptied], [written])[0].note).toBe('');
    });

    it('takes nothing over from or into a deleted one', () => {
      const deleted = make({ deletedAt: 2, updatedAt: 2 });
      const [merged] = mergeEntries(
        [{ ...written, photo: 'a.png' }],
        [deleted],
      );

      expect(merged).toMatchObject({ deletedAt: 2, updatedAt: 2 });
      expect([merged.longer, merged.note, merged.photo]).toStrictEqual([
        undefined,
        undefined,
        undefined,
      ]);
    });
  });
});
