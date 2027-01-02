import { createSupabase } from '@shared/services/supabase';
import { nativeApplicationVersion } from 'expo-application';
import { Platform } from 'react-native';
import { config } from '@/config';

const { supabaseKey, supabaseUrl } = config;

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
