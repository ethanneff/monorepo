import { useMemo } from 'react';
import { useAccess } from '@/access';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { describeGains, getTrialGains, type TrialGains } from './getTrialGains';

export type Trial = {
  /** The day it ends, and the paid plan begins if it renews. */
  endsOn: string;
  gains: TrialGains;
  /** The same in words, such as "11 days, 14 memories, and 3 extras". Left out while there is nothing. */
  line?: string;
  packageId?: string;
  willRenew: boolean;
};

/** The free trial under way, and what it gave so far. Nothing without one. */
export const useTrial = (): Trial | undefined => {
  const { isPlus, subscription } = useAccess();
  const saved = useStretch(({ entries }) => entries);
  const { endsAt, isTrial, packageId, willRenew } = subscription;
  // Until the store says what came after the end, nobody knows.
  const end = isPlus && isTrial && (endsAt ?? 0) > now() ? endsAt : undefined;

  return useMemo(() => {
    if (end === undefined) {
      return undefined;
    }

    const gains = getTrialGains(Object.values(saved), end);

    return {
      endsOn: getDay(end),
      gains,
      line: describeGains(gains),
      packageId,
      willRenew,
    };
  }, [end, packageId, saved, willRenew]);
};
