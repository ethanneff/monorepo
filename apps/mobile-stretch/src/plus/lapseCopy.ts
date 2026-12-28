import { type LapseReason } from '@/services.types';
import { formatDay } from '@/ui/formatDay';
import { type Fact } from './FactList';
import { type Lapse } from './getLapse';

type Copy = { kept: Fact[]; lead: string; title: string };

/** Why someone left. Only the id is kept. */
export const reasons: { id: LapseReason; title: string }[] = [
  { id: 'price', title: 'It costs too much' },
  { id: 'unused', title: 'I didn’t use it enough' },
  { id: 'challenges', title: 'The challenges weren’t for me' },
  { id: 'broken', title: 'Something didn’t work' },
  { id: 'curious', title: 'I only wanted to try it' },
];

const getKept = (memories: number): Fact[] => [
  ...(memories > 1
    ? [
        {
          icon: 'image-multiple-outline' as const,
          text: `All ${memories} of your memories, with their notes and photos.`,
        },
      ]
    : []),
  {
    icon: 'eye-outline',
    text: 'You see the last 30 days. Older ones are hidden, not deleted.',
  },
  {
    icon: 'white-balance-sunny',
    text: 'Your streak, your points, and a new challenge every day go on as before.',
  },
];

/** An ended trial and an ended plan read differently. */
export const getLapseCopy = (
  lapse: Lapse | undefined,
  memories: number,
): Copy => {
  const shared = { kept: getKept(memories) };

  if (lapse?.wasTrial) {
    return {
      ...shared,
      lead: 'You haven’t paid anything, and nothing will be charged. You’re on the free plan now.',
      title: 'Your free trial has ended',
    };
  }

  return {
    ...shared,
    lead: lapse?.endedOn
      ? `It ended on ${formatDay(lapse.endedOn)}. You’re on the free plan now.`
      : 'You’re on the free plan now.',
    title: 'Your Stretch+ plan has ended',
  };
};
