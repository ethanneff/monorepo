import { configure } from '@react-native-community/netinfo';
import { createServices } from '@shared/services';
import { expoNotifications } from '@shared/services/expo-notifications';
import { revenuecat } from '@shared/services/revenuecat';
import { setOnClock } from '@shared/services/set-on-clock';
import { supabaseAuth } from '@shared/services/supabase';
import { config } from '@/config';
import { supabase } from '@/data/client';
import { type ServiceNames } from '@/services.types';

// It asks Google once a minute whether the internet works. Only whether the
// phone is connected is used, which the phone itself knows.
configure({ reachabilityShouldRun: () => false });

const { revenuecatAndroidKey, revenuecatIosKey } = config;

// Metro leaves out a `require` that can never run, so the stores never get it.
const standIn = __DEV__
  ? (
      require('./testing/standInStore') as typeof import('./testing/standInStore')
    ).standIn
  : undefined;

const store =
  revenuecatAndroidKey && revenuecatIosKey
    ? revenuecat({ androidKey: revenuecatAndroidKey, iosKey: revenuecatIosKey })
    : standIn;

/** Whether anything can be bought in this build. */
export const hasStore = store !== undefined;

/** This app's name in the backend that every app shares. */
const APP = 'perfectday';

/** The only place this app names its vendors. It counts nothing and reports nothing. */
export const services = createServices<ServiceNames>({
  auth: supabase && supabaseAuth(supabase, APP),
  purchases: store,
  reminders: expoNotifications({ setOnClock }),
});
