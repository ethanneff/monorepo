import { icons } from '@/ui/icons';
import { type Fact } from './FactList';
import { getCancelPlace, storeName, storeTitle } from './storeName';

export const CARD_ACTION = 'Update your card';
export const CARD_TITLE = 'Your payment didn’t go through';

/** While the store still leaves Oddquest+ on. */
export const CARD_NOTE = `Your last payment for Oddquest+ didn’t go through. It stays on for now, while ${storeName} tries again. Update your card to keep it.`;

export const getCardLead = (wasTrial: boolean): string =>
  wasTrial
    ? `Your free trial ended, and ${storeName} couldn’t take the first payment. You haven’t paid anything so far, and Oddquest+ is off for now.`
    : `${storeTitle} couldn’t take the payment to renew Oddquest+, so it’s off for now.`;

/** What can still happen, both ways. */
export const cardFacts: Fact[] = [
  {
    icon: icons.payment,
    text: `${storeTitle} may try your card again. If that works, you pay for the plan, and Oddquest+ comes back by itself.`,
  },
  {
    icon: icons.cancel,
    text: `Don’t want it anymore? Cancel in ${getCancelPlace()}, so your card isn’t tried again.`,
  },
  {
    icon: icons.memories,
    text: 'Everything you made is kept, with a new challenge every day.',
  },
];
