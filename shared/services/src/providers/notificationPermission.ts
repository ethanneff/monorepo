import {
  AndroidImportance,
  getNotificationChannelAsync,
  getPermissionsAsync,
  type NotificationPermissionsStatus,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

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
  const { canAskAgain, granted } = status;
  if (granted)
    return (await isHidden(status, channelId)) ? 'denied' : 'granted';
  // Android 13 says "denied" before anyone is asked, so `status` can't tell.
  return canAskAgain ? 'unasked' : 'denied';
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

  return async () => {
    // Other phones have no channels, and warn when asked for one.
    if (Platform.OS === 'android') {
      channel ??= createChannel();
      await channel;
    }
    const { granted } = await requestPermissionsAsync();
    return granted;
  };
};
