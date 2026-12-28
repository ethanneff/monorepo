import { describe, expect, it } from '@jest/globals';
import { describeRecap } from '../describeRecap';

const tell = (change: number | undefined, activeDays = 5) =>
  describeRecap({ activeDays, change, name: 'Last week' });

describe('describeRecap', () => {
  it.each([
    [2, 'Last week felt longer than when you started'],
    [1, 'Last week felt a little longer than when you started'],
    [0, 'Last week felt about the same as when you started'],
    [-1, 'Last week went by a little faster than when you started'],
    [-3, 'Last week went by faster than when you started'],
    [undefined, 'Last week had 5 days with something new'],
  ])('says what a change of %s means', (change, title) => {
    expect(tell(change).title).toBe(title);
  });

  it('is kind about a week that did not improve', () => {
    expect(tell(0).lead).toBe(
      'No change this time. You still did something new on 5 days, and those are yours to keep.',
    );
    expect(tell(-2).lead).toBe(
      'Some weeks do that. You still did something new on 5 days, and those are yours to keep.',
    );
  });

  it('counts one day as one', () => {
    expect(tell(undefined, 1).title).toBe(
      'Last week had 1 day with something new',
    );
    expect(tell(0, 1).lead).toContain('on 1 day, and it is yours to keep.');
  });
});
