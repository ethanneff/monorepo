import { afterEach, describe, expect, it } from '@jest/globals';
import { endWalk, openApp, sent, startWalk } from '@/testing/app';
import {
  comeBackAt,
  countEvents,
  getSent,
  openTab,
  readCard,
  see,
  seeNo,
  tap,
  tapReminder,
  tapTwice,
  type,
} from '@/testing/walk';

const NOTE = 'Snow on the pier';
const OFFER = 'Stay on the free plan';

describe('task 2: an ordinary day', () => {
  afterEach(endWalk);

  it('turns a challenge into a memory, and offers Oddquest+ once a day at most', async () => {
    const phone = startWalk('2026-12-28T08:00');

    await openApp(phone, 'day7');
    await openTab('You');
    await tap('Usage statistics');
    await tapReminder('day-2026-12-28');

    const first = readCard();

    await tap('Swap it for another');
    seeNo(first);

    const second = readCard();

    await tap('Swap again with Oddquest+');
    see(OFFER);
    await tap('Close');
    see(second);
    await tap('Done it');
    await type('Add a note, if you like', NOTE);

    // The phone closes the app while someone writes.
    await openApp(phone);
    see(second);
    await tap('Done it');
    see(NOTE);
    await tap(/^4 of 5/u);
    await tapTwice('Save this day');
    see('That day just got wider', '+20 points', '7 days in a row');
    await tap('See you tomorrow');
    see('Today is done', NOTE);

    // The offer was already open today, so the recap ends without it.
    await tap(/^Your week is ready/u, /^4 of 5/u, 'Show my week', 'Done');
    see('Today is done');
    seeNo(OFFER);

    await comeBackAt('2026-12-29T08:00');
    seeNo(second);
    see('Done it');
    await openTab('Memories');
    see(NOTE);
    await tap('Look back, last week', 'Done');
    see('Something new on 6 days last week');
    await tap(OFFER);

    // It follows only one recap.
    await comeBackAt('2026-12-30T08:00');
    await tap('Look back, last week', 'Done');
    see('Memories');
    seeNo(OFFER);

    await openApp(phone);
    await openTab('Memories');
    see(NOTE);

    expect(countEvents('challenge_finished')).toBe(1);
    expect(getSent()).toContain('reflection_answered');
    // Analytics gets "unknown" for a word that it must not have.
    expect(getSent()).not.toMatch(new RegExp(`${NOTE}|unknown`, 'u'));
    expect(sent.errors).toStrictEqual([]);
  });
});
