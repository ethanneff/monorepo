import { configure } from '@react-native-community/netinfo';
import { createServices } from '@shared/services';
import { crashlytics } from '@shared/services/crashlytics';
import { expoNotifications } from '@shared/services/expo-notifications';
import { firebaseAnalytics } from '@shared/services/firebase-analytics';
import { hotUpdater } from '@shared/services/hot-updater';
import { posthog } from '@shared/services/posthog';
import { revenuecat } from '@shared/services/revenuecat';
import { sentry } from '@shared/services/sentry';
import { setOnClock } from '@shared/services/set-on-clock';
import { supabaseAuth, supabaseEmail } from '@shared/services/supabase';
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

// Metro leaves out a `require` that can never run, but only when the check is
// written out here in full. `pnpm check:bundle` proves it.
const testStore =
  __DEV__ || process.env.EXPO_PUBLIC_ENVIRONMENT === 'staging'
    ? (require('@/testing/purchases') as typeof import('@/testing/purchases'))
    : undefined;

const realStore =
  revenuecatAndroidKey && revenuecatIosKey
    ? revenuecat({
        androidKey: revenuecatAndroidKey,
        iosKey: revenuecatIosKey,
        isLinkedToAnalytics: false,
      })
    : undefined;

// It asks Google once a minute whether the internet works. Only whether the
// phone is connected is used, which the phone itself knows.
configure({ reachabilityShouldRun: () => false });

/** This app's name in the backend that every app shares. */
const APP = 'stretch';

/**
The only place this app names its vendors. A vendor without a key is off. Push is
left out: reminders are made on the phone, so nobody needs a code for sending them.
*/
export const services = createServices<ServiceNames>({
  analytics: [
    firebaseAnalytics(),
    ...(posthogKey ? [posthog({ canForget: true, key: posthogKey })] : []),
  ],
  auth: supabase && supabaseAuth(supabase, APP),
  email: supabase && supabaseEmail(supabase, APP),
  errors: [
    crashlytics({ isAnonymous: true }),
    ...(sentryDsn
      ? [sentry({ dsn: sentryDsn, environment, isAnonymous: true })]
      : []),
  ],
  purchases: testStore ? testStore.switchStores(realStore) : realStore,
  reminders: expoNotifications({ setOnClock }),
  updates:
    hotUpdaterKey && hotUpdaterUrl
      ? hotUpdater({ baseURL: hotUpdaterUrl, key: hotUpdaterKey })
      : undefined,
});
