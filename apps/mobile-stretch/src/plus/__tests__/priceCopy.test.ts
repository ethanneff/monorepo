import { describe, expect, it } from '@jest/globals';
import { type Package } from '@shared/services';
import { getPlanCopy, getTrialSteps } from '../priceCopy';

const now = new Date(2026, 11, 28, 14).getTime();

const makePackage = (change: Partial<Package> = {}): Package => ({
  amount: 39.99,
  currency: 'USD',
  id: 'yearly',
  period: 'year',
  price: '$39.99',
  title: 'Yearly',
  ...change,
});

describe('getPlanCopy', () => {
  it('says how long is free, then the full price', () => {
    expect(getPlanCopy(makePackage({ trialDays: 14 }))).toMatchObject({
      action: 'Try 14 days free',
      terms: '14 days free, then $39.99 a year. Cancel anytime in Settings.',
    });
  });

  it('never mentions a trial to someone who used theirs', () => {
    const copy = getPlanCopy(makePackage());

    expect(copy.action).toBe('Subscribe');
    expect(copy.terms).toBe(
      '$39.99 a year, renewed every year. Cancel anytime in Settings.',
    );
    expect(Object.values(copy).join(' ')).not.toMatch(/free|trial/iv);
  });

  it('uses the price of the store in another currency', () => {
    const yen = makePackage({
      amount: 5800,
      currency: 'JPY',
      price: '¥5,800',
      trialDays: 7,
    });

    expect(getPlanCopy(yen)).toMatchObject({
      perMonth: 'about ¥484/month',
      terms: '7 days free, then ¥5,800 a year. Cancel anytime in Settings.',
    });
  });

  it('rounds the monthly share up, so it never sounds cheaper', () => {
    expect(getPlanCopy(makePackage()).perMonth).toBe('about $3.34/month');
    expect(getPlanCopy(makePackage({ amount: 36 })).perMonth).toBe(
      'about $3.00/month',
    );
  });

  it('gives a monthly plan no share', () => {
    const month = makePackage({ period: 'month', price: '$9.99' });

    expect(getPlanCopy(month).perMonth).toBeUndefined();
    expect(getPlanCopy(month).terms).toBe(
      '$9.99 a month, renewed every month. Cancel anytime in Settings.',
    );
  });
});

describe('getTrialSteps', () => {
  it('names today, the reminder, and the day of the first payment', () => {
    const steps = getTrialSteps({
      canRemind: true,
      item: makePackage({ trialDays: 14 }),
      now,
    });

    expect(steps.map(({ title }) => title)).toStrictEqual([
      'Today',
      'January 9, 2027',
      'January 11, 2027',
    ]);
    expect(steps[1].detail).toBe('We remind you that the trial is ending.');
    expect(steps[2].detail).toContain('You pay $39.99 for the year');
  });

  it('does not promise a reminder the phone would not show', () => {
    const steps = getTrialSteps({
      canRemind: false,
      item: makePackage({ trialDays: 14 }),
      now,
    });

    expect(steps[1].detail).toBe(
      'We can remind you, once you turn on notifications.',
    );
  });

  it('leaves out a reminder that would come too late', () => {
    const steps = getTrialSteps({
      canRemind: true,
      item: makePackage({ trialDays: 1 }),
      now,
    });

    expect(steps).toHaveLength(2);
  });

  it('has no steps without a trial', () => {
    expect(
      getTrialSteps({ canRemind: true, item: makePackage(), now }),
    ).toStrictEqual([]);
  });
});
