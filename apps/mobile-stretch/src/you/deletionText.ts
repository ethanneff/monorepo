import { privacy } from '@/legal/privacy';
import { getCancelPlace } from '@/plus/storeName';
import { type Access } from '@/rules/access';
import { count } from '@/today/count';

const WHO = 'Google, PostHog, and RevenueCat';

const blocks =
  privacy.sections.find(({ title }) => title === 'Delete your account and data')
    ?.blocks ?? [];

/** The policy's own list of what goes away by itself. */
const getPolicyPoints = (): readonly string[] => {
  const points = blocks.find((block) => typeof block !== 'string');

  if (points === undefined) {
    throw new Error('The privacy policy no longer lists what stays');
  }

  return points;
};

/** The policy's own words about the emails with the sign-in codes. */
const getEmailRecords = (): string => {
  const words = blocks.find(
    (block): block is string =>
      typeof block === 'string' && block.startsWith('Resend keeps'),
  );

  if (words === undefined) {
    throw new Error('The privacy policy no longer says how long emails stay');
  }

  return words;
};

export const EMAILS = getEmailRecords();

export const VENDORS = `We also ask ${WHO} to delete what they hold under your account. Most of it is gone within days, and Google’s part within about two months.`;

/** Deleting reaches the account and this phone, and no other phone. */
export const OTHER_PHONES =
  'Another phone you used Oddquest on keeps its own copy of your days until you delete them there too. On that phone, open You, then Delete account.';

/** What carries no name, so nobody can delete it by hand, and when it goes. */
export const NAMELESS: readonly string[] = [
  ...getPolicyPoints(),
  'the random number Google gave this copy of the app, once nobody has opened it for about 9 months',
];

/** Who keeps a record of what someone bought. */
export const describeRecords = (hasAccount: boolean): string =>
  hasAccount
    ? 'Apple and Google keep their own records of what you buy.'
    : 'If you bought Oddquest+, RevenueCat keeps a record of it until you write to us with the order number on your receipt. Apple and Google keep their own records of what you buy.';

/** What people who signed out here kept on this phone. */
export type PutAway = {
  /** Left out when the phone can't read them. */
  days?: number;
  people: number;
};

/** "3 days from 2 accounts that signed out here" */
const namePutAway = ({ days, people }: PutAway): string => {
  const what = days ? count(days, 'day') : 'what was kept';
  const who = people === 1 ? 'an account' : count(people, 'account');

  return `${what} from ${who} that signed out here`;
};

/** Before deleting: what goes besides the person's own, or stays. */
export const describePutAway = (
  putAway: PutAway,
  hasAccount: boolean,
): string =>
  hasAccount
    ? `This leaves ${namePutAway(putAway)}. To delete that too, sign in there.`
    : `This also deletes ${namePutAway(putAway)}. Photos, and anything not backed up, are then gone for good. To keep them, sign in there first.`;

/** What the store goes on with unless this person cancels, and takes money for. */
export type PlanLeft = 'paid' | 'trial' | undefined;

export const getPlanLeft = ({ isPlus, subscription }: Access): PlanLeft => {
  const goesOn =
    isPlus &&
    // After a failed payment the store tries again, and calls it not renewing.
    (subscription.willRenew || subscription.paymentFailed === true);

  if (!goesOn) return undefined;

  return subscription.isTrial ? 'trial' : 'paid';
};

export const describePlanLeft = (plan: PlanLeft): string => {
  const place = getCancelPlace();

  switch (plan) {
    case 'paid': {
      return `Deleting doesn’t cancel your Oddquest+ plan. You’ll be charged for it until you cancel it in ${place}.`;
    }
    case 'trial': {
      return `Deleting doesn’t cancel your free trial. You’ll be charged when it ends, unless you cancel it in ${place}.`;
    }
    default: {
      return `Deleting doesn’t cancel Oddquest+. If you pay for it, cancel in ${place}.`;
    }
  }
};

export const describeQuestion = (
  putAway: PutAway,
  hasAccount: boolean,
  planLeft?: PlanLeft,
): string => {
  const others =
    hasAccount || putAway.people === 0
      ? ''
      : `This includes ${namePutAway(putAway)}. `;

  const plan = planLeft ? ` ${describePlanLeft(planLeft)}` : '';

  return `${others}Nobody can bring it back, and that includes us.${plan}`;
};

const describePhone = ({ people }: PutAway): string =>
  people === 0
    ? 'Nothing of yours is left on this phone.'
    : 'Nothing is left on this phone. What other accounts kept here is gone too.';

export const describeDeleted = (
  putAway: PutAway,
  hasAccount: boolean,
): string => {
  if (!hasAccount) return describePhone(putAway);

  const [start, rest] =
    putAway.people === 0
      ? ['Nothing of yours is left on this phone or in your account.', '']
      : [
          'Everything in this account is gone, here and on our server.',
          ` Still on this phone: ${namePutAway(putAway)}.`,
        ];

  return `${start} We asked ${WHO} to delete what they hold under it, which can take about two months.${rest}`;
};
