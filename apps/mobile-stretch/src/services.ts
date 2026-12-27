import { createServices } from '@shared/services';
import { crashlytics } from '@shared/services/crashlytics';
import { firebaseAnalytics } from '@shared/services/firebase-analytics';
import { posthog } from '@shared/services/posthog';
import { sentry } from '@shared/services/sentry';
import { config } from '@/config';
import { type ServiceNames } from '@/services.types';

const { environment, posthogKey, sentryDsn } = config;

export const services = createServices<ServiceNames>({
  analytics: [
    firebaseAnalytics(),
    ...(posthogKey ? [posthog({ key: posthogKey })] : []),
  ],
  errors: [
    crashlytics(),
    ...(sentryDsn ? [sentry({ dsn: sentryDsn, environment })] : []),
  ],
});
