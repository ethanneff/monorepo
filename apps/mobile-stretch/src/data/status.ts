import { type User } from '@shared/services';
import { create } from 'zustand';
import { useStretch } from '@/store/store';

type Status = {
  isSyncing: boolean;
  /** Why the last sync did not finish. */
  problem?: 'failed' | 'offline';
  syncedAt?: number;
  /** Who is signed in, `null` for nobody. Missing until the phone knows. */
  user?: null | User;
};

/** What this phone knows about the account while the app is open. */
export const useStatus = create<Status>(() => ({ isSyncing: false }));

type Account = Omit<Status, 'user'> & {
  email?: string;
  /** `ended` when the phone still holds someone's data, but not their session. */
  state: 'ended' | 'signedIn' | 'signedOut';
};

const getState = (
  owner: string | undefined,
  user: Status['user'],
): Account['state'] => {
  if (owner === undefined) {
    return 'signedOut';
  }

  return user === undefined || user?.id === owner ? 'signedIn' : 'ended';
};

export const useAccount = (): Account => {
  const { user, ...status } = useStatus();
  const owner = useStretch((state) => state.owner);

  return { ...status, email: user?.email, state: getState(owner, user) };
};

/** The account to sync with: signed in, and the owner of what is on the phone. */
export const getSyncOwner = (): string | undefined => {
  const { user } = useStatus.getState();
  const { owner } = useStretch.getState();

  return user && user.id === owner ? owner : undefined;
};
