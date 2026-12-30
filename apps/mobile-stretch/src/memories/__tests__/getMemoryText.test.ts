import { describe, expect, it } from '@jest/globals';
import { challenges } from '@/challenges/library';
import { makeEntry } from '@/rules/testing';
import { getMemoryText } from '../getMemoryText';

const done = challenges
  .filter(({ easier }) => easier !== undefined)
  .slice(0, 3);

describe('getMemoryText', () => {
  it('gives the version that was done', () => {
    const read = (easier?: boolean) =>
      done.map(({ id }) =>
        getMemoryText(makeEntry('2026-12-22', { challengeId: id, easier })),
      );

    expect(read()).toStrictEqual(done.map(({ text }) => text));
    expect(read(true)).toStrictEqual(done.map(({ easier }) => easier?.text));
  });

  it('has words for a challenge this version does not know', () => {
    expect(getMemoryText(makeEntry('2026-12-22'))).toBe(
      'A challenge from another version of Oddquest',
    );
  });
});
