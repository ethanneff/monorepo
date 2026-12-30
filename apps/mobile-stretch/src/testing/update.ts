import { createMMKV } from 'react-native-mmkv';
import { type Update } from '@/update/types';

const disk = createMMKV({ id: 'stretch-testing-update' });

const KEY = 'answer';

/** Opening a link can bring Android to the front again, which asks once more. */
const LINK_MS = 2000;

/** What the made-up server says about this version. */
export const setStandInUpdate = (status: Update['status']): void => {
  disk.set(KEY, JSON.stringify({ setAt: Date.now(), status }));
};

/**
Answers in place of the server once a test link has set it. The next time the
app comes back it is over, as if they had updated.
*/
export const askStandInUpdate = (): undefined | Update => {
  type Saved = { setAt: number; status: Update['status'] };
  const text = disk.getString(KEY);

  if (text === undefined) {
    return undefined;
  }

  const { setAt, status } = JSON.parse(text) as Saved;

  if (Date.now() - setAt > LINK_MS) {
    disk.remove(KEY);

    return undefined;
  }

  return {
    latest: '99.0.0',
    status,
    storeUrl: 'https://apps.apple.com/us/app/id1',
  };
};
