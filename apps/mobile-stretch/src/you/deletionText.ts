import { privacy } from '@/legal/privacy';

const WHO = 'Google, PostHog, and RevenueCat';

/** The policy's own list of what goes away by itself. */
const getPolicyPoints = (): readonly string[] => {
  const points = privacy.sections
    .find(({ title }) => title === 'Delete your account and data')
    ?.blocks.find((block) => typeof block !== 'string');

  if (points === undefined) {
    throw new Error('The privacy policy no longer lists what stays');
  }

  return points;
};

export const VENDORS = `We also ask ${WHO} to delete what they hold under your account. Most of it is gone within days, and Google’s part within about two months.`;

/** What nobody deletes right away, and for how long it stays. */
export const getWhatStays = (hasAccount: boolean): readonly string[] => [
  ...getPolicyPoints(),
  'the random number Google gave this copy of the app, until nobody has opened it for about 9 months',
  ...(hasAccount
    ? []
    : [
        'RevenueCat’s record of a plan you bought, until you write to us with the order number on your receipt',
      ]),
  'what Apple or Google keeps about the things you buy',
];

export const describeDeleted = (hasAccount: boolean): string =>
  hasAccount
    ? `Nothing of yours is left on this phone or in your account. We asked ${WHO} to delete what they hold under it, which can take about two months.`
    : 'Nothing of yours is left on this phone.';
