import {
  impactAsync,
  ImpactFeedbackStyle,
  notificationAsync,
  NotificationFeedbackType,
} from 'expo-haptics';

/** Some phones can't do it, and stay still. */
const tryTo = async (work: () => Promise<void>): Promise<void> => {
  try {
    await work();
  } catch {
    // Nothing on screen depends on it.
  }
};

export const tapSoftly = (): void => {
  void tryTo(() => impactAsync(ImpactFeedbackStyle.Light));
};

export const celebrate = (): void => {
  void tryTo(() => notificationAsync(NotificationFeedbackType.Success));
};
