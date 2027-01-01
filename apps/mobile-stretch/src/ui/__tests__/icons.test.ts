import { describe, expect, it } from '@jest/globals';
import { categories } from '../categories';
import { icons } from '../icons';

describe('icons', () => {
  it('has one for each thing, and never the same for two', () => {
    const names = [
      ...Object.values(icons),
      ...Object.values(categories).map(({ icon }) => icon),
    ];

    expect(names).toHaveLength(new Set(names).size);
  });
});
