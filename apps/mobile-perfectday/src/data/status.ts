import { createStatus, getAccountState } from '@shared/sync';
import { useDay } from '@/store/store';

/** What this phone knows about the account while the app is open. */
export const { getSyncOwner, useStatus } = createStatus(
  () => useDay.getState().owner,
);

export const useAccount = () => {
  const { user, ...status } = useStatus();
  const owner = useDay((state) => state.owner);
  const email = useDay((state) => state.ownerEmail);

  return { ...status, email, state: getAccountState(owner, user) };
};
