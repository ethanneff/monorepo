import { afterEach, describe, expect, it } from '@jest/globals';
import { endWalk, openApp, sent, startWalk } from '@/testing/app';
import { comeBackAt, readCard, see, seeNo, tap } from '@/testing/walk';

const TITLE = '30 Days of Play';

const finishToday = async (): Promise<void> => {
  await tap('Done it', /^4 of 5/u, 'Save this day', 'See you tomorrow');
};

/** Starts a journey on the free plan and does its free days. */
const doFreeDays = async (): Promise<void> => {
  await openApp(startWalk('2026-12-28T09:00'), 'day14');
  await finishToday();
  await tap(/^Journeys, Try the first three days/u, new RegExp(TITLE, 'u'));
  await tap('Start the free three days', 'Go to today');

  for (const day of ['29', '30', '31']) {
    // eslint-disable-next-line no-await-in-loop -- one day comes after another
    await comeBackAt(`2026-12-${day}T09:00`);
    see(`of ${TITLE}`);
    // eslint-disable-next-line no-await-in-loop -- one day comes after another
    await finishToday();
  }
};

describe('a journey after its free days', () => {
  afterEach(endWalk);

  it('says that the next day waits, and stops saying so above the challenge', async () => {
    await doFreeDays();
    see(`Day 4 of ${TITLE}`);
    seeNo('Try the first three days');

    await comeBackAt('2027-01-01T09:00');
    see(
      `Your free days of ${TITLE} are done. Day 4 is waiting below.`,
      `Day 4 of ${TITLE}, part of Oddquest+`,
    );
    await finishToday();
    see(`Day 4 of ${TITLE}, part of Oddquest+`);

    await comeBackAt('2027-01-02T09:00');
    seeNo(TITLE);

    expect(sent.errors).toStrictEqual([]);
  });

  it('goes on the same day for someone who gets Oddquest+', async () => {
    await doFreeDays();
    await comeBackAt('2027-01-01T09:00');

    const daily = readCard();

    await tap(new RegExp(`^Day 4 of ${TITLE}`, 'u'), 'Try 14 days free');
    await tap('Go on with day 4');
    see(`Day 4 of ${TITLE}`);
    seeNo('waiting below', daily);
    await finishToday();
    see(`Day 4 of ${TITLE}`, `Day 5 of ${TITLE} is next`);

    expect(sent.errors).toStrictEqual([]);
  });
});
