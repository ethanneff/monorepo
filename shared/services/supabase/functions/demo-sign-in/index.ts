import { withSupabase } from 'npm:@supabase/server@1';
import { handleDemoSignIn } from './handler.ts';

export default {
  fetch: withSupabase(
    { auth: 'publishable:*' },
    async (request, { supabaseAdmin }) =>
      handleDemoSignIn({
        body: await request.json().catch(() => null),
        getSecret: (name) => Deno.env.get(name),
        makeToken: async (email) => {
          const { data, error } = await supabaseAdmin.auth.admin.generateLink({
            email,
            type: 'magiclink',
          });
          if (error) {
            console.error('The demo sign-in could not be made', error);
            return undefined;
          }
          return {
            // Only the server can set this. See the script in mobile-stretch.
            isDemo: data.user.app_metadata.is_demo === true,
            token: data.properties.hashed_token,
          };
        },
        takeTry: async () => {
          const { data } = await supabaseAdmin.rpc('take_demo_try');
          return data === true;
        },
      }),
  ),
};
