import { describe, expect, it } from '@jest/globals';
import { getLevel, getPoints } from '../points';
import { makeEntry } from '../testing';

const day = '2026-12-21';

describe('getPoints', () => {
  it('gives 10 for finishing', () => {
    expect.assertions(1);

    expect(getPoints(makeEntry(day))).toBe(10);
  });

  it('adds 5 for answering', () => {
    expect.assertions(1);

    expect(getPoints(makeEntry(day, { longer: 3 }))).toBe(15);
  });

  it('adds 5 for a note or a photo', () => {
    expect.assertions(2);

    expect(getPoints(makeEntry(day, { note: 'Went well' }))).toBe(15);
    expect(getPoints(makeEntry(day, { photo: 'file://a.jpg' }))).toBe(15);
  });

  it('does not count an empty note', () => {
    expect.assertions(1);

    expect(getPoints(makeEntry(day, { note: '  ' }))).toBe(10);
  });

  it('gives 20 at most for one entry', () => {
    expect.assertions(1);

    expect(
      getPoints(
        makeEntry(day, { longer: 5, note: 'Yes', photo: 'file://a.jpg' }),
      ),
    ).toBe(20);
  });

  it('gives nothing for unfinished or deleted entries', () => {
    expect.assertions(3);

    expect(getPoints(makeEntry(day, { status: 'active' }))).toBe(0);
    expect(getPoints(makeEntry(day, { status: 'swapped' }))).toBe(0);
    expect(getPoints(makeEntry(day, { deletedAt: 1 }))).toBe(0);
  });
});

describe('getLevel', () => {
  it('is level 1 at 0 points', () => {
    expect.assertions(1);

    expect(getLevel(0)).toStrictEqual({ level: 1, next: 50, progress: 0 });
  });

  it('is level 1 at 49 points and level 2 at 50', () => {
    expect.assertions(2);

    expect(getLevel(49)).toMatchObject({ level: 1, next: 50 });
    expect(getLevel(50)).toStrictEqual({ level: 2, next: 150, progress: 0 });
  });

  it('starts levels at 0, 50, 150, 300, and 500', () => {
    expect.assertions(5);

    expect(getLevel(149).level).toBe(2);
    expect(getLevel(150).level).toBe(3);
    expect(getLevel(299).level).toBe(3);
    expect(getLevel(300).level).toBe(4);
    expect(getLevel(500).level).toBe(5);
  });

  it('makes each step 50 longer than the last', () => {
    expect.assertions(2);

    expect(getLevel(749).level).toBe(5);
    expect(getLevel(750)).toStrictEqual({ level: 6, next: 1050, progress: 0 });
  });

  it('reports the share of the level that is done', () => {
    expect.assertions(2);

    expect(getLevel(25).progress).toBe(0.5);
    expect(getLevel(100).progress).toBe(0.5);
  });

  it('treats negative points as 0', () => {
    expect.assertions(1);

    expect(getLevel(-5)).toStrictEqual({ level: 1, next: 50, progress: 0 });
  });
});
