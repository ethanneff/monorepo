import { describe, expect, it } from '@jest/globals';
import { getShare, shortenMonth, shortenWeek } from '../words';

describe('insight words', () => {
  it('begins a bar at the shortest answer', () => {
    expect([1, 3, 5].map((length) => getShare(length))).toStrictEqual([
      0, 0.5, 1,
    ]);
  });

  it('names a month only where it begins', () => {
    expect(shortenWeek('2026-11-30')).toStrictEqual({
      begins: 'Nov',
      short: '30',
    });
    expect(shortenWeek('2026-12-07', '2026-11-30')).toStrictEqual({
      begins: 'Dec',
      short: '7',
    });
    expect(shortenWeek('2026-12-14', '2026-12-07')).toStrictEqual({
      short: '14',
    });
  });

  it('names a year only where it begins', () => {
    expect(shortenMonth('2026-12-01', '2026-11-01')).toStrictEqual({
      short: 'D',
    });
    expect(shortenMonth('2027-01-01', '2026-12-01')).toStrictEqual({
      begins: '’27',
      short: 'J',
    });
  });
});
