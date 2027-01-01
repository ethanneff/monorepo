import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { formatDay } from '../formatDay';

describe('formatDay', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-28T12:00:00Z') });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('names the weekday of a day this year', () => {
    expect(formatDay('2026-12-28')).toBe('Monday, December 28');
    expect(formatDay('2026-01-01')).toBe('Thursday, January 1');
  });

  it('gives the year of an older day', () => {
    expect(formatDay('2025-12-28')).toBe('December 28, 2025');
  });
});
