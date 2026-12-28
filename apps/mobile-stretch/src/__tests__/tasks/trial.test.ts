import { afterEach, describe, expect, it } from '@jest/globals';
import { closeApp, endWalk, openApp, sent, startWalk } from '@/testing/app';
import { setStore } from '@/testing/phones';
import {
  comeBackAt,
  countEvents,
  getSent,
  openTab,
  see,
  seeNo,
  setTime,
  tap,
  tapTwice,
} from '@/testing/walk';

describe('task 4: start a trial, cancel it, and lapse', () => {
  afterEach(endWalk);

  it('keeps Stretch+ until the trial ends, takes no money, and asks why once', async () => {
    const phone = startWalk('2026-12-28T09:00');

    await openApp(phone, 'day14');
    await openTab('You');
    await tap('Usage statistics', 'Your plan, Free');
    see(
      'January 11, 2027: You pay $39.99 for the year, unless you cancel at least 24 hours before the trial ends.',
    );
    await tapTwice('Try 14 days free');
    see('It’s free until January 11, 2027.');

    expect(countEvents('trial_started')).toBe(1);

    await tap('Remind me', 'Choose an extra challenge');
    see('Take up to three a day');

    expect(phone.reminders.get('trial')?.title).toBe(
      'Your free trial ends Monday, January 11',
    );

    await openApp(phone);
    await openTab('You');
    await tap('Manage subscription, Trial, then $39.99 on January 11, 2027');
    see('Manage subscription, Ends on January 11, 2027');

    expect(phone.reminders.has('trial')).toBe(false);

    await comeBackAt('2027-01-10T09:00');
    see('Manage subscription, Ends on January 11');
    await comeBackAt('2027-01-12T09:00');
    see('Your plan, Free');
    await openTab('Today');
    see('Your free trial has ended', 'You haven’t paid anything');
    see('All 12 of your memories');
    await tap('It costs too much', 'Answer', 'Carry on with the free plan');
    see('Done it');

    await openApp(phone);
    see('Done it');
    seeNo('What made you stop?');

    expect(getSent()).toContain('"reason":"price"');
    expect(sent.errors).toStrictEqual([]);
  });

  it('ends on a phone that is offline too, and lets someone skip the question', async () => {
    const phone = startWalk('2026-12-28T09:00');

    await openApp(phone, 'day14');
    await openTab('You');
    await tap('Your plan, Free', 'Try 14 days free');
    await tap('Choose an extra challenge');
    await openApp(phone);
    await openTab('You');
    await tap(/^Manage subscription, Trial/u);
    await closeApp();
    setStore('offline');

    // The store can't say if it renewed, so there are three days of grace.
    setTime('2027-01-13T09:00');
    await openApp(phone);
    await tap('Swap it for another');
    see('Swap it for another');

    await comeBackAt('2027-01-15T09:00');
    await tap('Swap it for another');
    see('Swap again with Stretch+');
    seeNo('What made you stop?');

    await closeApp();
    setStore('cancelled');
    await openApp(phone);
    see('Your free trial has ended', 'You haven’t paid anything');
    await tap('Carry on with the free plan');
    see('Swap again with Stretch+');

    expect(sent.errors).toStrictEqual([]);
  });
});

describe('a payment that has to be approved first', () => {
  afterEach(endWalk);

  const WAITING = 'Your payment is on its way';

  const pay = async () => {
    const phone = startWalk('2026-12-28T09:00');

    await openApp(phone, 'day14');
    await closeApp();
    setStore('pending');
    await openApp(phone);
    await openTab('You');
    await tap('Your plan, Free', 'Try 14 days free');
    see(WAITING, 'after January 4, 2027');
    await tap('Carry on with the free plan');

    return phone;
  };

  it('is remembered after a restart, until Stretch+ opens', async () => {
    const phone = await pay();

    await openApp(phone);
    see(WAITING, 'Done it');
    await openTab('You');
    await tap('Your plan, Free until your payment is approved');
    see(WAITING);
    seeNo('Try 14 days free', '$39.99');

    await closeApp();
    setStore('trial');
    await openApp(phone);
    seeNo(WAITING);
    await openTab('You');
    see(/^Manage subscription, Trial/mu);

    expect(sent.errors).toStrictEqual([]);
  });

  it('is forgotten after 7 days, and the offer is back', async () => {
    const phone = await pay();

    setTime('2027-01-04T08:00');
    await openApp(phone);
    see(WAITING);
    await comeBackAt('2027-01-05T08:00');
    seeNo(WAITING);
    await openTab('You');
    await tap('Your plan, Free');
    see('Try 14 days free');

    expect(sent.errors).toStrictEqual([]);
  });
});
