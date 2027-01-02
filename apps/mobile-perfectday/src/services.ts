import { configure } from '@react-native-community/netinfo';
import { createServices } from '@shared/services';
import { expoNotifications } from '@shared/services/expo-notifications';
import { supabaseAuth, supabaseEmail } from '@shared/services/supabase';
import { supabase } from '@/data/client';
import { type ServiceNames } from '@/services.types';

// It asks Google once a minute whether the internet works. Only whether the
// phone is connected is used, which the phone itself knows.
configure({ reachabilityShouldRun: () => false });

/** This app's name in the backend that every app shares. */
const APP = 'perfectday';

/** The only place this app names its vendors. It counts nothing and reports nothing. */
export const services = createServices<ServiceNames>({
  auth: supabase && supabaseAuth(supabase, APP),
  email: supabase && supabaseEmail(supabase, APP),
  reminders: expoNotifications(),
});
