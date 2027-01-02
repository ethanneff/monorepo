import { type User } from '@shared/services';
import { create, type StoreApi, type UseBoundStore } from 'zustand';

/** `ended` when the phone still holds someone's data, but not their session. */
export type AccountState = 'ended' | 'signedIn' | 'signedOut';

export type Status = {
  isSyncing: boolean;
  /** Why the last sync did not finish. */
  problem?: 'failed' | 'offline';
  syncedAt?: number;
  /** Who is signed in, `null` for nobody. Missing until the phone knows. */
  user?: null | User;
};

export type UseStatus = UseBoundStore<StoreApi<Status>>;

/** What a phone knows about the account while the app is open. */
export const createStatus = (
  /** The account that the data on the phone belongs to. */
  getOwner: () => string | undefined,
): {
  /** The account to sync with: signed in, and the owner of what is on the phone. */
  getSyncOwner: () => string | undefined;
  useStatus: UseStatus;
} => {
  const useStatus = create<Status>(() => ({ isSyncing: false }));

  return {
    getSyncOwner: () => {
      const { user } = useStatus.getState();
      const owner = getOwner();

      return user && user.id === owner ? owner : undefined;
    },
    useStatus,
  };
};

export const getAccountState = (
  owner: string | undefined,
  user: Status['user'],
): AccountState => {
  if (owner === undefined) {
    return 'signedOut';
  }

  return user === undefined || user?.id === owner ? 'signedIn' : 'ended';
};
