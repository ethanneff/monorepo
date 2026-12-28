import {
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

export const hasNotificationPermission = async () => {
  const { granted } = await getPermissionsAsync();
  return granted;
};

export const getNotificationPermission = async () => {
  const { canAskAgain, granted } = await getPermissionsAsync();
  if (granted) return 'granted';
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
