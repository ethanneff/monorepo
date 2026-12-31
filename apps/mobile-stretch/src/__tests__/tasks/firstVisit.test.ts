import { afterEach, describe, expect, it } from '@jest/globals';
import { endWalk, openApp, sent, startWalk } from '@/testing/app';
import {
  countEvents,
  isOn,
  openTab,
  readCard,
  see,
  seeNo,
  tap,
  tapTwice,
} from '@/testing/walk';

describe('task 1: first visit to first challenge', () => {
  afterEach(endWalk);

  it('picks up at the question someone left, and ends with a first memory', async () => {
    const phone = startWalk('2026-12-28T09:00');

    await openApp(phone);
    await tap('Get started', /^Mindful/u, 'Continue');
    await tap(/^Curious/u, 'Talking to strangers');

    // The phone closes the app halfway.
    await openApp(phone);
    see('How far should we stretch?');

    expect([isOn(/^Curious/u), isOn('Talking to strangers')]).toStrictEqual([
      true,
      true,
    ]);

    await tap('Continue', /^2 of 5/u, 'Continue');
    see('You picked mindful, so try this');
    await tap('Show me');

    const [first] = readCard().split(' Mindful, ', 1);

    await tap('Done it', /^4 of 5/u);
    await tapTwice('Save this minute');
    see(`Your first memory, +15 points. ${first}`);

    // Nothing is counted before a yes, and then one challenge for two taps.
    expect(sent.events).toStrictEqual([]);

    await tap('Yes, count mine');

    expect(countEvents('challenge_finished')).toBe(1);

    await tap('Continue', 'Remind me at 9:00 AM');

    // Today has its memory, so the first reminder is for tomorrow.
    expect(phone.reminders.keys().next().value).toBe('day-2026-12-29');

    see('14 days free, then $39.99 a year.');
    await tap('Stay on the free plan');
    see('Your first day');

    const today = readCard();

    await openApp(phone);
    see('Your first day', today);
    seeNo('$39.99');
    await openTab('Memories');
    see(`Monday, December 28. Mindful. ${first}`);
    await openTab('You');
    see('Your plan, Free', 'Daily reminder, 9:00 AM');

    expect(sent.errors).toStrictEqual([]);
  });
});
