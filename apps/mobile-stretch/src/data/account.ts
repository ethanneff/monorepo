import { wipe } from '@shared/services';
import { now } from '@shared/time';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { refreshAccess } from '@/access';
import { forgetAge } from '@/age/age';
import { forgetHeld } from '@/analytics';
import { services } from '@/services';
import { attempt } from '@/store/attempt';
import { isBlank } from '@/store/disk';
import { clearShown } from '@/store/photos';
import { useStretch } from '@/store/store';
import { hasBackup } from './remote';
import { useStatus } from './status';
import { syncNow } from './sync';

/** What is left of the backup after deleting the account went wrong. */
export type Backup = 'gone' | 'kept' | 'unknown';

export type SentCode = { email: string; sentAt: number };

/** A code stays good for an hour, as set in Supabase. */
export const CODE_LASTS_MS = 60 * 60 * 1000;

const KEY = 'sent-code';

// The phone can close the app while someone reads the code in their email.
const FILE = 'stretch-sign-in';
const disk = createMMKV({ id: FILE });

/** Where the sign-in service keeps the session. */
const SESSION_FILE = 'supabase-auth';

export const forgetCode = (): void => {
  // It holds the person's email address.
  wipe(disk);
};

/** The code someone is still waiting for. After its hour, it is wiped. */
export const getSentCode = (): SentCode | undefined => {
  const text = disk.getString(KEY);
  const sent = text === undefined ? undefined : (JSON.parse(text) as SentCode);

  if (sent && now() - sent.sentAt >= CODE_LASTS_MS) {
    forgetCode();

    return undefined;
  }

  return sent;
};

const wipeOldCode = (): void => {
  attempt(getSentCode);
};

// Someone who never opens the sign-in page again leaves their address too.
wipeOldCode();
AppState.addEventListener('change', wipeOldCode);

export const sendCode = async (email: string): Promise<SentCode> => {
  await services.auth.sendCode(email);

  const sent = { email, sentAt: now() };

  disk.set(KEY, JSON.stringify(sent));

  return sent;
};

/** Deleting the account failed. The `cause` says why. */
export class DeletionError extends Error {
  public readonly backup: Backup;

  public constructor(backup: Backup, cause: unknown) {
    super(`The account was not deleted, and its backup is ${backup}`, {
      cause,
    });
    this.name = 'DeletionError';
    this.backup = backup;
  }
}

/** Syncs now, and reports a failure instead of throwing it. */
export const tryToSync = async (): Promise<'done' | 'waiting'> => {
  try {
    await syncNow();
  } catch (error) {
    services.errors.capture(error);
  }

  return useStatus.getState().problem === undefined ? 'done' : 'waiting';
};

/** Signs in, shows this account's data, and brings in what it has backed up. */
export const signIn = async (
  email: string,
  code: string,
): Promise<'done' | 'waiting'> => {
  const user = await services.auth.verifyCode(email, code);

  if (
    useStretch.getState().actions.openAccount(user.id, user.email ?? email) ===
    'failed'
  ) {
    await services.auth.signOut();
    throw new Error('Oddquest could not switch accounts');
  }

  forgetCode();
  useStatus.setState({ problem: undefined, syncedAt: undefined, user });
  void refreshAccess();

  return tryToSync();
};

/** Whether the email address and the session are gone from the phone's files. */
const isForgotten = (): boolean => {
  const check = attempt(
    () =>
      // A short address could pass for what a wiped file still holds.
      disk.getString(KEY) === undefined &&
      [FILE, SESSION_FILE].every((id) => isBlank(id)),
  );

  return !check.hasFailed && check.value;
};

const leave = (): void => {
  forgetCode();
  useStatus.setState({
    problem: undefined,
    syncedAt: undefined,
    user: null,
  });
  void refreshAccess();
};

/** Signs out, and keeps what is on the phone for later or removes it. */
export const signOut = async (
  choice: 'keep' | 'remove',
): Promise<'done' | 'failed'> => {
  await services.auth.signOut();

  const { closeAccount, removeAll } = useStretch.getState().actions;
  const result = choice === 'keep' ? closeAccount() : removeAll();
  const shown = await clearShown();

  leave();

  return choice === 'remove' && (shown === 'failed' || !isForgotten())
    ? 'failed'
    : result;
};

const findBackup = async (): Promise<Backup> => {
  try {
    return (await hasBackup()) ? 'kept' : 'gone';
  } catch {
    return 'unknown';
  }
};

// The server deletes the backup first and the sign-in after it, and its answer
// can get lost. So after a failure only asking again tells what is left.
const deleteOnServer = async (): Promise<void> => {
  try {
    await hasBackup();
  } catch (error) {
    // Without a connection, nothing was asked to be deleted.
    throw new DeletionError('kept', error);
  }

  try {
    await services.auth.deleteAccount();
  } catch (error) {
    throw new DeletionError(await findBackup(), error);
  }
};

/**
Deletes the account's data on the server, if there is one, then the phone's. When
the server part fails it rejects with a `DeletionError`, and the phone keeps all.

Someone signed out deletes everything on this phone, also what was put away when
someone signed out. With an account, what others put away here stays. Say so first:
`countPutAway` in the store's actions tells whether there is any.
*/
export const deleteEverything = async (
  hasAccount: boolean,
): Promise<'done' | 'failed'> => {
  if (hasAccount) {
    await deleteOnServer();
  }

  const result = useStretch
    .getState()
    .actions.removeAll({ withPutAway: !hasAccount });
  const shown = await clearShown();

  forgetHeld();
  forgetAge();
  leave();

  return shown === 'failed' || !isForgotten() ? 'failed' : result;
};
