import { afterEach, describe, expect, it } from '@jest/globals';
import { endWalk, openApp, sent, startWalk } from '@/testing/app';
import { comeBackAt, openTab, see, seeNo, tap } from '@/testing/walk';

const finishToday = () => tap('Done it', /^3 of 5/u, 'Save this day');

describe('task 3: coming back after a missed week', () => {
  afterEach(endWalk);

  it('welcomes someone back, keeps their days, and allows two rest days a week', async () => {
    const phone = startWalk('2026-12-28T09:00');

    await openApp(phone, 'missedWeek');
    see(
      'Welcome back',
      'All 10 days you saved are still here, and today can be the next one.',
    );
    seeNo(/broke|lost|missed/iu);
    await finishToday();
    see('1 day in a row', '2 rest days left');
    await tap('See you tomorrow');

    // Tuesday and Wednesday are rest days.
    await comeBackAt('2026-12-31T09:00');
    await finishToday();
    see('2 days in a row', '0 rest days left');
    await tap('See you tomorrow');

    // Friday is one too many.
    await openApp(phone);
    await comeBackAt('2027-01-02T09:00');
    await finishToday();
    see('1 day in a row');
    await tap('See you tomorrow');
    await openTab('You');
    see('13 days in all');

    expect(sent.errors).toStrictEqual([]);
  });
});
