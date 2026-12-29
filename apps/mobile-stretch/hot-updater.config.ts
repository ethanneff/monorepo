import { expo } from '@hot-updater/expo';
import { supabaseDatabase, supabaseStorage } from '@hot-updater/supabase';
import { defineConfig, localSecrets, secret } from 'hot-updater';
import { apiKeys, insights, remoteConfig } from 'hot-updater/plugins';

const supabaseUrl = 'https://ptmlwnvdwsdwnxlxjhil.supabase.co';
// `localSecrets` reads this from `.env.hotupdater`, which Git ignores.
const supabaseServiceRoleKey = secret('HOT_UPDATER_SUPABASE_SERVICE_ROLE_KEY');

export default defineConfig({
  build: expo(),
  database: supabaseDatabase({ supabaseServiceRoleKey, supabaseUrl }),
  plugins: [apiKeys(), insights(), remoteConfig()],
  secrets: localSecrets(),
  storage: supabaseStorage({
    bucketName: 'hot-updater-storage',
    supabaseServiceRoleKey,
    supabaseUrl,
  }),
  updateStrategy: 'fingerprint',
});
