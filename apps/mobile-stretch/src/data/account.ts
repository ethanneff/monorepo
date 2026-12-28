import { createMMKV } from 'react-native-mmkv';
import { refreshAccess } from '@/access';
import { forgetHeld } from '@/analytics';
import { now } from '@/clock';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { useStatus } from './status';
import { syncNow } from './sync';

export type SentCode = { email: string; sentAt: number };

/** A code stays good for an hour, as set in Supabase. */
export const CODE_LASTS_MS = 60 * 60 * 1000;

const KEY = 'sent-code';

// The phone can close the app while someone reads the code in their email.
const disk = createMMKV({ id: 'stretch-sign-in' });

export const forgetCode = (): void => {
  disk.remove(KEY);
};

/** The code someone is still waiting for, if it can still be good. */
export const getSentCode = (): SentCode | undefined => {
  const text = disk.getString(KEY);
  const sent = text === undefined ? undefined : (JSON.parse(text) as SentCode);

  return sent && now() - sent.sentAt < CODE_LASTS_MS ? sent : undefined;
};

export const sendCode = async (email: string): Promise<SentCode> => {
  await services.auth.sendCode(email);

  const sent = { email, sentAt: now() };

  disk.set(KEY, JSON.stringify(sent));

  return sent;
};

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

  if (useStretch.getState().actions.openAccount(user.id) === 'failed') {
    await services.auth.signOut();
    throw new Error('Stretch could not switch accounts');
  }

  forgetCode();
  useStatus.setState({ problem: undefined, syncedAt: undefined, user });
  void refreshAccess();

  return tryToSync();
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

  leave();

  return result;
};

/** Deletes the account's data on the server, if there is one, then the phone's. */
export const deleteEverything = async (
  hasAccount: boolean,
): Promise<'done' | 'failed'> => {
  if (hasAccount) {
    await services.auth.deleteAccount();
  }

  const result = useStretch.getState().actions.removeAll();

  forgetHeld();
  leave();

  return result;
};
