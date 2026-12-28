import { describe, expect, it } from '@jest/globals';
import { describeMinutes } from '../words';

describe('describeMinutes', () => {
  it('names one minute and several', () => {
    expect(describeMinutes({ minutes: 1 })).toBe('1 minute');
    expect(describeMinutes({ minutes: 10 })).toBe('10 minutes');
  });

  it('adds the trip when people go there specially', () => {
    expect(describeMinutes({ minutes: 10, trip: true })).toBe(
      '10 minutes, plus the trip',
    );
  });
});
