import { afterEach, describe, expect, it } from '@jest/globals';
import { closeApp, endWalk, openApp, sent, startWalk } from '@/testing/app';
import { deleteApp } from '@/testing/phones';
import { answerQuestions } from '@/testing/visits';
import {
  countEvents,
  openTab,
  see,
  seeNo,
  tap,
  tapTwice,
} from '@/testing/walk';

describe('task 5: buy, delete the app, and restore', () => {
  afterEach(endWalk);

  it('buys once for two quick taps, and finds the plan again in a new install', async () => {
    const phone = startWalk('2026-12-28T09:00');

    await openApp(phone, 'day14');
    await openTab('You');
    await tap(
      'Usage statistics',
      'Your plan, Free',
      /^Monthly, \$9\.99 a month/u,
    );
    see('Renews every month until you cancel');
    await tapTwice('Subscribe');
    see('Welcome to Stretch+');

    expect(countEvents('purchase_finished')).toBe(1);

    await openApp(phone);
    await openTab('You');
    see('Manage subscription, Renews on January 28, 2027');

    await closeApp();
    deleteApp(phone);
    await openApp(phone);
    await tap('Get started');
    await answerQuestions();
    see('Stay on the free plan');
    // The one trial is used up.
    seeNo('days free');
    await tap('Restore purchases');
    see('Welcome to Stretch+');

    await openApp(phone);
    see('Swap it for another');
    await openTab('You');
    see('Manage subscription, Renews on');

    expect(sent.errors).toStrictEqual([]);
  });
});
