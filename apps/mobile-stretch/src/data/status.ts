import {
  type AccountState,
  createStatus,
  getAccountState,
  type Status,
} from '@shared/sync';
import { useStretch } from '@/store/store';

/** What this phone knows about the account while the app is open. */
export const { getSyncOwner, useStatus } = createStatus(
  () => useStretch.getState().owner,
);

type Account = Omit<Status, 'user'> & { email?: string; state: AccountState };

export const useAccount = (): Account => {
  const { user, ...status } = useStatus();
  const owner = useStretch((state) => state.owner);

  return {
    ...status,
    email: user?.email,
    state: getAccountState(owner, user),
  };
};
