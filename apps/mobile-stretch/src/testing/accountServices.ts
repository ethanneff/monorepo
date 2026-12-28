import { jest } from '@jest/globals';
import { createServices } from '@shared/services';
// eslint-disable-next-line no-restricted-imports -- this stands in for src/services.ts
import { createSupabase, supabaseAuth } from '@shared/services/supabase';
import { startBackend } from './backend';
import { standIn } from './purchases';

const { supabaseKey, supabaseUrl } = startBackend(0);

/** The app's own database client, talking to the made-up server. */
export const supabase = createSupabase({ key: supabaseKey, url: supabaseUrl });

export const capture = jest.fn();

/**
For tests about accounts, instead of the usual `@/services`: the real sign-in
code, talking to the made-up server.
*/
export const services = createServices({
  auth: supabaseAuth(supabase, 'stretch'),
  errors: [{ capture }],
  purchases: standIn,
});
