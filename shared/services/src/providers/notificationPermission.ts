import {
  AndroidImportance,
  getNotificationChannelAsync,
  getPermissionsAsync,
  type NotificationPermissionsStatus,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

/** An answer that comes sooner is the phone's own: it showed no question. */
const INSTANT = 700;

/** How the last question on Android ended without a yes: `closed` or `no`. */
const ANSWER = 'answer';
const memory = createMMKV({ id: 'notification-permission' });

/**
Android asks again after Back, but reports it like the second no, which blocks for
good. Only a first no leaves a trace: after it, `canAskAgain` is still true.
*/
const rememberAnswer = (
  { canAskAgain, granted }: NotificationPermissionsStatus,
  took: number,
) => {
  if (granted) {
    memory.remove(ANSWER);
  } else {
    const isClosed =
      !canAskAgain && took >= INSTANT && memory.getString(ANSWER) !== 'no';
    memory.set(ANSWER, isClosed ? 'closed' : 'no');
  }
};

const canStillAsk = ({ canAskAgain }: NotificationPermissionsStatus) =>
  canAskAgain ||
  (Platform.OS === 'android' && memory.getString(ANSWER) === 'closed');

export const hasNotificationPermission = async () => {
  const { granted } = await getPermissionsAsync();
  return granted;
};

/** Someone can allow notifications and still turn off every place they show. */
const isHidden = async (
  { ios }: NotificationPermissionsStatus,
  channelId: string,
) => {
  if (Platform.OS === 'android') {
    const channel = await getNotificationChannelAsync(channelId);
    return channel?.importance === AndroidImportance.NONE;
  }
  return (
    ios?.allowsAlert === false &&
    ios.allowsDisplayInNotificationCenter === false &&
    ios.allowsDisplayOnLockScreen === false
  );
};

export const getNotificationPermission = async (channelId: string) => {
  const status = await getPermissionsAsync();
  if (status.granted)
    return (await isHidden(status, channelId)) ? 'denied' : 'granted';
  // Android 13 says "denied" before anyone is asked, so `status` can't tell.
  return canStillAsk(status) ? 'unasked' : 'denied';
};

/** Android 13 only shows the permission prompt once a channel exists. */
export const createPermissionRequest = (
  channelId: string,
  channelName: string,
) => {
  let channel: null | Promise<void> = null;

  const createChannel = async () => {
    try {
      await setNotificationChannelAsync(channelId, {
        importance: AndroidImportance.DEFAULT,
        name: channelName,
      });
    } catch (error) {
      channel = null;
      throw error;
    }
  };

  const ask = async () => {
    // Other phones have no channels, and warn when asked for one.
    if (Platform.OS !== 'android') {
      const { granted } = await requestPermissionsAsync();
      return granted;
    }
    channel ??= createChannel();
    await channel;
    const start = Date.now();
    const status = await requestPermissionsAsync();
    rememberAnswer(status, Date.now() - start);
    return status.granted;
  };

  let asking: null | Promise<boolean> = null;

  const askOnce = async () => {
    try {
      return await ask();
    } finally {
      asking = null;
    }
  };

  // Many reminders at once are one question, also when someone closes it.
  return () => (asking ??= askOnce());
};
