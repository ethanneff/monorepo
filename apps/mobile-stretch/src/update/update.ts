import { now } from '@shared/time';
import { nativeApplicationVersion } from 'expo-application';
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';
import { supabase } from '@/data/client';
import { AccountError } from '@/data/remote';
import { type Update } from './types';

type Saved = {
  /** The version someone said "Not now" to. */
  putOff?: string;
  update?: Update;
};

type State = Saved & { askedAt?: number; isAsking: boolean };

const HOUR = 60 * 60 * 1000;

const KEY = 'state';

const disk = createMMKV({ id: 'stretch-update' });

// Metro leaves out a `require` that can never run, but only when the check is
// written out here in full. `pnpm check:bundle` proves it.
const testUpdate =
  __DEV__ || process.env.EXPO_PUBLIC_ENVIRONMENT === 'staging'
    ? (require('@/testing/update') as typeof import('@/testing/update'))
    : undefined;

/** What this same version was told before. After an update it says nothing. */
export const readUpdate = (): Saved => {
  const text = disk.getString(KEY);

  if (text === undefined) {
    return {};
  }

  const { installed, ...saved } = JSON.parse(text) as Saved & {
    installed: string;
  };

  return installed === nativeApplicationVersion ? saved : {};
};

// Read at once, so nobody gets past a required update by going offline.
export const useUpdate = create<State>()(() => ({
  ...readUpdate(),
  isAsking: false,
}));

useUpdate.subscribe(({ putOff, update }) => {
  disk.set(
    KEY,
    JSON.stringify({ installed: nativeApplicationVersion, putOff, update }),
  );
});

/** The version to suggest, until someone puts it off. */
export const useNewVersion = (): undefined | Update =>
  useUpdate(({ putOff, update }) =>
    update?.status === 'optional' && update.latest !== putOff
      ? update
      : undefined,
  );

export const isTooOld = (): boolean =>
  useUpdate.getState().update?.status === 'required';

const askServer = async (): Promise<undefined | Update> => {
  if (!supabase) {
    return undefined;
  }

  const answered = await supabase
    .rpc('get_app_update', {
      app_id: 'stretch',
      platform_name: Platform.OS,
      version: nativeApplicationVersion ?? '',
    })
    .retry(false);

  if (answered.error) {
    throw new AccountError(answered.status, answered.error.code);
  }

  const answer = answered.data as null | {
    latest: string;
    status: string;
    store_url: string;
  };

  // A later server can say more than this version knows.
  return answer?.status === 'optional' || answer?.status === 'required'
    ? {
        latest: answer.latest,
        status: answer.status,
        storeUrl: answer.store_url,
      }
    : undefined;
};

/** Makes the next time ask again, whenever that is. */
export const forgetUpdate = (): void => {
  useUpdate.setState({
    askedAt: undefined,
    putOff: undefined,
    update: undefined,
  });
};

/**
Asks whether this version may still open, at most once an hour. Someone who has
to update is asked about each time, so a mistake is over as soon as it is
corrected. Without an answer the last one stays, and nobody new is locked out.
*/
export const refreshUpdate = async (): Promise<void> => {
  const { askedAt, isAsking } = useUpdate.getState();
  const isRecent = askedAt !== undefined && Math.abs(now() - askedAt) < HOUR;

  if (isAsking || (isRecent && !isTooOld())) {
    return;
  }

  useUpdate.setState({ isAsking: true });

  try {
    const update = testUpdate?.askStandInUpdate() ?? (await askServer());

    useUpdate.setState({ askedAt: now(), update });
  } catch (error) {
    // Being offline is ordinary.
    if (!(error instanceof AccountError && error.isOffline)) {
      throw error;
    }
  } finally {
    useUpdate.setState({ isAsking: false });
  }
};

/** Hides the suggestion until there is an even newer version. */
export const putOffUpdate = (): void => {
  useUpdate.setState(({ update }) => ({ putOff: update?.latest }));
};
