import { useCallback, useState } from 'react';
import { useAccess } from '@/access';
import { storeName } from '@/plus/storeName';
import { type CheckoutStatus, useCheckout } from '@/plus/useCheckout';
import { usePlans } from '@/plus/usePlans';

type Answer = { text: string; tone: 'error' | 'info' };

const problems: Partial<Record<CheckoutStatus, Answer>> = {
  notFound: {
    text: `${storeName[0].toUpperCase()}${storeName.slice(1)} has no Stretch+ for you on this account.`,
    tone: 'info',
  },
  restoreFailed: {
    text: `We couldn’t reach ${storeName}. Try again in a moment.`,
    tone: 'error',
  },
};

const on: Answer = { text: 'Stretch+ is on.', tone: 'info' };

/** Looks for a plan someone bought before, and what to tell them after it. */
export const useRestore = () => {
  const { isPlus } = useAccess();
  const { items } = usePlans();
  const { restore, status } = useCheckout('feature');
  const [hasAsked, setHasAsked] = useState(false);

  const handleRestore = useCallback(async () => {
    setHasAsked(false);
    await restore(items);
    setHasAsked(true);
  }, [items, restore]);

  return {
    answer:
      problems[status] ??
      (hasAsked && status === 'idle' && isPlus ? on : undefined),
    isRestoring: status === 'restoring',
    restore: handleRestore,
  };
};
