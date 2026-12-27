/* eslint-disable @typescript-eslint/no-deprecated -- Firebase prefers installation IDs over tokens now, but they need a native opt-in and tokens still work. */
import {
  deleteToken,
  getMessaging,
  getToken,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import { type PushProvider } from '../types';
import {
  askNotificationPermission,
  hasNotificationPermission,
} from './notificationPermission';

type Options = {
  removeToken: (token: string) => Promise<void>;
  saveToken: (token: string) => Promise<void>;
};

export const messaging = ({
  removeToken,
  saveToken,
}: Options): PushProvider => {
  let stopRefresh: (() => void) | null = null;

  const save = async () => {
    await saveToken(await getToken(getMessaging()));
    stopRefresh ??= onTokenRefresh(getMessaging(), saveToken);
  };

  return {
    identify: async () => {
      if (await hasNotificationPermission()) await save();
    },
    register: async () => {
      const isGranted = await askNotificationPermission('default', 'General');
      if (!isGranted) return 'denied';
      await save();
      return 'granted';
    },
    unregister: async () => {
      stopRefresh?.();
      stopRefresh = null;
      if (!(await hasNotificationPermission())) return;
      try {
        await removeToken(await getToken(getMessaging()));
      } finally {
        // A deleted token gets no pushes, even if the server still lists it.
        await deleteToken(getMessaging());
      }
    },
  };
};
/* eslint-enable @typescript-eslint/no-deprecated */
