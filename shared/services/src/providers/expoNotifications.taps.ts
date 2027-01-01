import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  DEFAULT_ACTION_IDENTIFIER,
  type EventSubscription,
  getLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications';
import { type RemindersProvider } from '../types';

const isReminderTap = ({
  actionIdentifier,
  notification,
}: NotificationResponse) => {
  const { trigger } = notification.request;
  const isPush = trigger && 'type' in trigger && trigger.type === 'push';
  return actionIdentifier === DEFAULT_ACTION_IDENTIFIER && !isPush;
};

export const createTaps = (): RemindersProvider['onOpen'] => {
  const listeners = new Set<(id: string) => void>();
  let lastTap: null | string = null;
  let subscription: EventSubscription | null = null;

  const report = (response: NotificationResponse) => {
    if (!isReminderTap(response)) return;
    clearLastNotificationResponse();
    const { date, request } = response.notification;
    // The tap that started the app can arrive twice: saved, then as an event.
    const tap = `${request.identifier}@${date}`;
    if (tap === lastTap) return;
    lastTap = tap;
    for (const listener of listeners) listener(request.identifier);
  };

  return (listener) => {
    listeners.add(listener);
    subscription ??= addNotificationResponseReceivedListener(report);
    const saved = getLastNotificationResponse();
    if (saved) report(saved);
    return () => {
      listeners.delete(listener);
      if (listeners.size > 0) return;
      subscription?.remove();
      subscription = null;
    };
  };
};
