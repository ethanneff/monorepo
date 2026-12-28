import { storeName } from './storeName';
import { type CheckoutStatus } from './useCheckout';

/** What to say about buying or restoring. With `canRestore` it can start from there. */
export const checkoutCopy: Partial<
  Record<
    CheckoutStatus,
    { canRestore?: true; text: string; tone: 'error' | 'info' }
  >
> = {
  cancelled: {
    text: 'No problem. You haven’t subscribed, and there’s nothing to pay.',
    tone: 'info',
  },
  failed: {
    canRestore: true,
    text: 'That didn’t go through, so Stretch+ isn’t on. Try again, or restore it if you were charged.',
    tone: 'error',
  },
  notFound: {
    text: `${storeName === 'Google Play' ? storeName : 'The App Store'} has no Stretch+ plan for the account on this phone.`,
    tone: 'info',
  },
  restoreFailed: {
    canRestore: true,
    text: `We couldn’t reach ${storeName} to look for your plan. Check your connection and try again.`,
    tone: 'error',
  },
  restoring: { text: 'Looking for a plan you already have', tone: 'info' },
  unconfirmed: {
    text: `Thank you. Your purchase went through, and ${storeName} still has to confirm it. There’s no need to buy again.`,
    tone: 'info',
  },
};
