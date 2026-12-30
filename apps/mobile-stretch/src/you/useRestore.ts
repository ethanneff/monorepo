import { useCallback, useState } from 'react';
import { useAccess } from '@/access';
import { checkoutCopy } from '@/plus/checkoutCopy';
import { useCheckout } from '@/plus/useCheckout';
import { usePlans } from '@/plus/usePlans';

type Answer = { text: string; tone: 'error' | 'info' };

const on: Answer = { text: 'Oddquest+ is on.', tone: 'info' };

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

  const getAnswer = (): Answer | undefined => {
    if (status === 'notFound' || status === 'restoreFailed') {
      return checkoutCopy[status];
    }

    return hasAsked && status === 'idle' && isPlus ? on : undefined;
  };

  return {
    answer: getAnswer(),
    isRestoring: status === 'restoring',
    restore: handleRestore,
  };
};
