import { createSupabase } from '@shared/services/supabase';
import { nativeApplicationVersion } from 'expo-application';
import { Platform } from 'react-native';
import { config } from '@/config';

// Metro leaves out a `require` that can never run, but only when the check is
// written out here in full. `pnpm check:bundle` proves it.
const standIn =
  (__DEV__ || process.env.EXPO_PUBLIC_ENVIRONMENT === 'staging') &&
  process.env.EXPO_PUBLIC_STAND_IN_STORE === 'true'
    ? (require('@/testing/backend') as typeof import('@/testing/backend'))
    : undefined;

const { supabaseKey, supabaseUrl } = standIn?.startBackend() ?? config;

/** The app's database client. Undefined until its keys are set. */
export const supabase =
  supabaseKey && supabaseUrl
    ? createSupabase({
        // So the server can still understand an old version after a change.
        headers: {
          'x-app-platform': Platform.OS,
          'x-app-version': nativeApplicationVersion ?? '',
        },
        key: supabaseKey,
        url: supabaseUrl,
      })
    : undefined;
