import { describe, expect, it } from '@jest/globals';
import { challenges } from '@/challenges/library';
import { makeEntry } from '@/rules/testing';
import { findMemories } from '../findMemories';

const [challenge] = challenges;

const cafe = makeEntry('2026-12-22', {
  id: 'cafe',
  note: 'The café by the river',
});
const plain = makeEntry('2026-11-03', {
  challengeId: challenge.id,
  id: 'plain',
});
const entries = [cafe, plain];

describe('findMemories', () => {
  it.each([
    ['a word of the note', 'river', [cafe]],
    ['a word without its accent', 'CAFE', [cafe]],
    ['every word, in any order', 'river the', [cafe]],
    ['a word of the challenge', challenge.text.slice(0, 12), [plain]],
    ['the category', challenge.category, [plain]],
    ['the month', 'november', [plain]],
    ['the day of the week', 'tuesday dec', [cafe]],
    ['words that are not together anywhere', 'river november', []],
    ['only spaces', '  ', []],
  ])('looks for %s', (_, query, found) => {
    expect(findMemories(entries, query)).toStrictEqual(found);
  });
});
