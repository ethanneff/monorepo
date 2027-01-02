import { getAccountState } from '@shared/sync';
import { services } from '@/services';
import { useDay } from '@/store/store';
import { OtherAccountError } from './otherAccountError';
import { hasBackup } from './remote';
import { useStatus } from './status';
import { syncNow } from './sync';

export const sendCode = (email: string): Promise<void> =>
  services.auth.sendCode(email);

/** Syncs now, and reports a failure instead of throwing it. */
export const tryToSync = async (): Promise<'done' | 'waiting'> => {
  try {
    await syncNow();
  } catch (error) {
    services.errors.capture(error);
  }

  return useStatus.getState().problem === undefined ? 'done' : 'waiting';
};

/** Signs in, and brings this phone and the account together. */
export const signIn = async (
  email: string,
  code: string,
): Promise<'done' | 'waiting'> => {
  const user = await services.auth.verifyCode(email, code);
  const { actions, owner } = useDay.getState();

  if (owner !== undefined && owner !== user.id) {
    await services.auth.signOut();
    throw new OtherAccountError();
  }

  actions.openAccount(user.id, user.email ?? email);
  useStatus.setState({ problem: undefined, syncedAt: undefined, user });

  return tryToSync();
};

const empty = (): void => {
  useDay.wipe();
  useStatus.setState({
    problem: undefined,
    syncedAt: undefined,
    user: null,
  });
};

/**
Signs out and empties this phone. The account keeps all of it, so nothing happens
while something has yet to be sent there.
*/
export const signOut = async (): Promise<'done' | 'unsent'> => {
  await tryToSync();

  if (Object.keys(useDay.getState().unsent).length > 0) {
    return 'unsent';
  }

  await services.auth.signOut();
  empty();

  return 'done';
};

/** An answer that got lost can still have deleted the account. */
const isAccountGone = async (): Promise<boolean> => {
  try {
    return !(await hasBackup());
  } catch {
    return false;
  }
};

/** Whether this phone can still reach the account its data belongs to. */
const isSignedIn = (): boolean =>
  getAccountState(useDay.getState().owner, useStatus.getState().user) ===
  'signedIn';

/**
Deletes the account's data, if this phone is signed in, and then the phone's. With a
session that ended only the phone is emptied, and the backup stays.
*/
export const deleteEverything = async (): Promise<void> => {
  if (isSignedIn()) {
    try {
      await services.auth.deleteAccount();
    } catch (error) {
      if (!(await isAccountGone())) {
        throw error;
      }
    }
  }

  empty();
};
