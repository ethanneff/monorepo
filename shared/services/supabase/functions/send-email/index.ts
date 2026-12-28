import { withSupabase } from 'npm:@supabase/server@1';
import { handleSendEmail } from './handler.ts';

export default {
  fetch: withSupabase(
    { auth: 'user' },
    async (request, { supabase, userClaims }) =>
      handleSendEmail({
        apiKey: Deno.env.get('RESEND_API_KEY') ?? '',
        body: await request.json().catch(() => null),
        domain: Deno.env.get('EMAIL_DOMAIN') ?? '',
        fetch,
        hasAccess: async (app) => {
          const { data } = await supabase.rpc('has_app_access', {
            app_id: app,
          });
          return data === true;
        },
        user: { email: userClaims?.email, id: userClaims?.id ?? '' },
      }),
  ),
};
