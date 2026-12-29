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
