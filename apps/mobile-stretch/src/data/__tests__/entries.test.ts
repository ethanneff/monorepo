import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { type Entry } from '@/types';
import { mergeEntries } from '../entries';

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

  it('keeps the photo on this phone', () => {
    const mine = make({ photo: 'a.png' });
    const [merged] = mergeEntries(
      [mine],
      [make({ note: 'There', photo: 'b.png', updatedAt: 1 })],
    );

    expect(merged).toMatchObject({ note: 'There', photo: 'a.png' });
  });
});
