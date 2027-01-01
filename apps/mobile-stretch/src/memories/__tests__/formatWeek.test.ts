import { describe, expect, it } from '@jest/globals';
import { formatWeek } from '../formatWeek';

const today = '2026-12-30';

describe('formatWeek', () => {
  it.each([
    ['2026-12-28', 'This week'],
    ['2026-12-21', 'Last week'],
    ['2026-12-07', 'December 7 to 13'],
    ['2026-11-30', 'November 30 to December 6'],
    ['2025-12-22', 'December 22 to 28, 2025'],
    ['2025-12-29', 'December 29, 2025 to January 4, 2026'],
  ])('calls the week of %s "%s"', (week, name) => {
    expect(formatWeek(week, today)).toBe(name);
  });
});
