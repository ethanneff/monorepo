import { withSupabase } from 'npm:@supabase/server@1';
import { handleDeleteAccount } from './handler.ts';
import { forgetPerson } from './vendors.ts';

export default {
  fetch: withSupabase(
    { auth: 'user' },
    async (request, { supabase, supabaseAdmin, userClaims }) =>
      handleDeleteAccount({
        body: await request.json().catch(() => null),
        deleteUser: (id) => supabaseAdmin.auth.admin.deleteUser(id),
        forgetPerson: (app, userId) => {
          // Keeps the function alive after the answer, for 150 seconds or more.
          EdgeRuntime.waitUntil(
            forgetPerson({
              app,
              getSecret: (name) => Deno.env.get(name),
              send: fetch,
              userId,
              wait: (time) =>
                new Promise((resolve) => {
                  setTimeout(resolve, time);
                }),
            }),
          );
        },
        leaveApp: async (app) => supabase.rpc('leave_app', { app_id: app }),
        userId: userClaims?.id,
      }),
  ),
};
