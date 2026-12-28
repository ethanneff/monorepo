import { withSupabase } from 'npm:@supabase/server@1';
import { handleSendEmail } from './handler.ts';

export default {
  fetch: withSupabase({ auth: 'user' }, async (request, { userClaims }) =>
    handleSendEmail({
      apiKey: Deno.env.get('RESEND_API_KEY') ?? '',
      body: await request.json().catch(() => null),
      domain: Deno.env.get('EMAIL_DOMAIN') ?? '',
      fetch,
      user: { email: userClaims?.email, id: userClaims?.id ?? '' },
    }),
  ),
};
