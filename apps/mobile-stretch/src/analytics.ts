import { services } from '@/services';
import { type Events } from '@/services.types';
import { useStretch } from '@/store/store';

/** Counts something, unless the person turned usage statistics off. */
export const track = <Name extends keyof Events>(
  event: Name,
  properties: Events[Name],
): void => {
  if (useStretch.getState().settings.statistics) {
    services.analytics.track(event, properties);
  }
};

/** Turns the services' own counting on and off with the person's setting. */
export const startAnalytics = (): (() => void) => {
  services.analytics.setEnabled(useStretch.getState().settings.statistics);

  return useStretch.subscribe(({ settings }, previous) => {
    if (settings.statistics !== previous.settings.statistics) {
      services.analytics.setEnabled(settings.statistics);
    }
  });
};
