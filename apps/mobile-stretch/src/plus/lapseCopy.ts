import { type LapseReason } from '@/services.types';
import { formatDay } from '@/ui/formatDay';
import { icons } from '@/ui/icons';
import { type Fact } from './FactList';
import { type Lapse } from './getLapse';
import { storeTitle } from './storeName';

type Copy = { lead: string; title: string };

/** Why someone left. Only the id is kept. */
export const reasons: { id: LapseReason; title: string }[] = [
  { id: 'price', title: 'It costs too much' },
  { id: 'unused', title: 'I didn’t use it enough' },
  { id: 'challenges', title: 'The challenges weren’t for me' },
  { id: 'broken', title: 'Something didn’t work' },
  { id: 'curious', title: 'I only wanted to try it' },
];

const NOW = 'You’re on the free plan now.';

/** What stays on the free plan, however Oddquest+ ended. */
export const getKept = (memories: number): Fact[] => [
  ...(memories > 1
    ? [
        {
          icon: icons.memories,
          text: `All ${memories} of your memories, with their notes and photos.`,
        },
      ]
    : []),
  {
    icon: icons.hidden,
    text: 'You see the last 30 days. Older ones are hidden, not deleted.',
  },
  {
    icon: icons.today,
    text: 'Your days in a row, your points, and a new challenge every day go on as before.',
  },
];

/** An ended trial, an ended plan, and a refund read differently. A failed payment has a page of its own. */
export const getLapseCopy = (
  lapse: Exclude<Lapse, { kind: 'payment' }>,
): Copy => {
  switch (lapse.kind) {
    case 'refund': {
      return {
        lead: `${storeTitle} gave your money back. ${NOW}`,
        title: 'Your Oddquest+ plan was refunded',
      };
    }
    case 'trial': {
      return {
        lead: `You haven’t paid anything, and nothing will be charged. ${NOW}`,
        title: 'Your free trial has ended',
      };
    }
    default: {
      return {
        lead: lapse.endedOn
          ? `It ended on ${formatDay(lapse.endedOn)}. ${NOW}`
          : NOW,
        title: 'Your Oddquest+ plan has ended',
      };
    }
  }
};
