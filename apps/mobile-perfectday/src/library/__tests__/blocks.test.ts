import { describe, expect, it } from '@jest/globals';
import { isProven, startsSmall } from '@/testing/library';
import { library } from '../blocks';

const steps = library.flatMap((block) => block.steps);

describe('the library', () => {
  it('gives every step a why, and a source unless it is comfort', () => {
    const bad = steps.filter((step) => !isProven(step));

    expect(bad).toStrictEqual([]);
  });

  it('starts every block with one to three core steps, which come first', () => {
    expect(library.filter((block) => !startsSmall(block))).toStrictEqual([]);
  });

  it('covers a whole day and a week, and warns where a body is at work', () => {
    expect(library).toHaveLength(19);
    expect(steps.length).toBeGreaterThan(90);
    expect(
      library.filter(({ care }) => care !== undefined).map(({ id }) => id),
    ).toStrictEqual(
      expect.arrayContaining(['get-stronger', 'loosen-up', 'weekly-care']),
    );
  });

  it('names every block and step once, short enough for the database', () => {
    const ids = [...library, ...steps].map(({ id }) => id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(Math.max(...ids.map(({ length }) => length))).toBeLessThan(100);
  });
});
