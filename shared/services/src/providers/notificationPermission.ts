import {
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';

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

export const askNotificationPermission = async (
  channelId: string,
  channelName: string,
) => {
  // Android 13 only shows the permission prompt once a channel exists.
  await setNotificationChannelAsync(channelId, {
    importance: AndroidImportance.DEFAULT,
    name: channelName,
  });
  const { granted } = await requestPermissionsAsync();
  return granted;
};
