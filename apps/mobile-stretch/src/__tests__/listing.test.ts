/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const listing = readFileSync(
  path.join(__dirname, '../../store/listing.md'),
  'utf8',
);

/** The texts to paste into the stores, in order. */
const texts = listing
  .split('```text\n')
  .slice(1)
  .map((part) => part.split('\n```', 1)[0]);

const byteLength = (text: string): number => Buffer.byteLength(text, 'utf8');

describe('the store listing', () => {
  it.each([
    ['Apple’s name', 0, 30],
    ['the subtitle', 1, 30],
    ['the promotional text', 2, 170],
    ['the keywords', 3, 100],
    ['Google’s name', 4, 30],
    ['the short description', 5, 80],
    ['the description', 6, 4000],
  ])('keeps %s within the limit', (_name, index, limit) => {
    expect.assertions(2);

    expect(texts).toHaveLength(7);
    expect(byteLength(texts[index])).toBeLessThanOrEqual(limit);
  });

  it('spends no keyword on a word that already counts', () => {
    expect.assertions(1);

    const words = new Set(
      `${texts[0]} ${texts[1]}`.toLowerCase().split(/[ :]+/u),
    );

    expect(
      texts[3].split(',').filter((keyword) => words.has(keyword)),
    ).toStrictEqual([]);
  });

  it('names no price', () => {
    expect.assertions(1);

    expect(texts.filter((text) => /[$£€]/u.test(text))).toStrictEqual([]);
  });
});
