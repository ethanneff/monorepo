import { createSupabase } from '@shared/services/supabase';
import { config } from '@/config';

const { supabaseKey, supabaseUrl } = config;

/** The app's database client. Undefined until its keys are set. */
export const supabase =
  supabaseKey && supabaseUrl
    ? createSupabase({ key: supabaseKey, url: supabaseUrl })
    : undefined;
