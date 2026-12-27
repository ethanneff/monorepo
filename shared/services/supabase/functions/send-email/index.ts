import { withSupabase } from 'npm:@supabase/server@1';
import { handleSendEmail } from './handler.ts';

export default {
  fetch: withSupabase({ auth: 'user' }, async (request, { userClaims }) =>
    handleSendEmail({
      apiKey: Deno.env.get('RESEND_API_KEY') ?? '',
      appName: Deno.env.get('APP_NAME') ?? '',
      body: await request.json().catch(() => null),
      fetch,
      from: Deno.env.get('EMAIL_FROM') ?? '',
      user: { email: userClaims?.email, id: userClaims?.id ?? '' },
    }),
  ),
};
