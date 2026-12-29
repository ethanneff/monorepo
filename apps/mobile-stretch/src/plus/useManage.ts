import { useCallback, useState } from 'react';
import { refreshAccess } from '@/access';
import { services } from '@/services';
import { getCancelPlace } from './storeName';

type Page = 'payment' | 'plans';

const problems: Record<Page, string> = {
  payment: `We couldn’t open the page for your card. You can change it in ${getCancelPlace()}.`,
  plans: `We couldn’t open your plan. You can change or cancel it in ${getCancelPlace()}.`,
};

/** Opens the store's own page for the plan or the card, and says where it is when that fails. */
export const useManage = (page: Page = 'plans') => {
  const [problem, setProblem] = useState<string>();

  const manage = useCallback(async () => {
    setProblem(undefined);

    try {
      await services.purchases.manage(page);
      await refreshAccess();
    } catch (error) {
      services.errors.capture(error);
      setProblem(problems[page]);
    }
  }, [page]);

  return { manage, problem };
};
