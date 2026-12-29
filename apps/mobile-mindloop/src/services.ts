import { createServices } from '@shared/services';
import { crashlytics } from '@shared/services/crashlytics';
import { expoNotifications } from '@shared/services/expo-notifications';
import { firebaseAnalytics } from '@shared/services/firebase-analytics';
import { hotUpdater } from '@shared/services/hot-updater';
import { messaging } from '@shared/services/messaging';
import { posthog } from '@shared/services/posthog';
import { revenuecat } from '@shared/services/revenuecat';
import { sentry } from '@shared/services/sentry';
import {
  supabaseAuth,
  supabaseEmail,
  supabasePushTokens,
} from '@shared/services/supabase';
import { config } from '@/config';
import { supabase } from '@/data/client';
import { type ServiceNames } from '@/services.types';

const {
  environment,
  hotUpdaterKey,
  hotUpdaterUrl,
  posthogKey,
  revenuecatAndroidKey,
  revenuecatIosKey,
  sentryDsn,
} = config;

/** This app's name in the backend that every app shares. */
const APP = 'mindloop';

/** The only place this app names its vendors. A vendor without a key is off. */
export const services = createServices<ServiceNames>({
  analytics: [
    firebaseAnalytics(),
    ...(posthogKey ? [posthog({ key: posthogKey })] : []),
  ],
  auth: supabase && supabaseAuth(supabase, APP),
  email: supabase && supabaseEmail(supabase, APP),
  errors: [
    crashlytics(),
    ...(sentryDsn ? [sentry({ dsn: sentryDsn, environment })] : []),
  ],
  purchases:
    revenuecatAndroidKey && revenuecatIosKey
      ? revenuecat({
          androidKey: revenuecatAndroidKey,
          iosKey: revenuecatIosKey,
        })
      : undefined,
  push: supabase && messaging(supabasePushTokens(supabase, APP)),
  reminders: expoNotifications(),
  updates:
    hotUpdaterKey && hotUpdaterUrl
      ? hotUpdater({ baseURL: hotUpdaterUrl, key: hotUpdaterKey })
      : undefined,
});
