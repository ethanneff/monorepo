import { withSupabase } from 'npm:@supabase/server@1';
import { handleDeleteAccount } from './handler.ts';

export default {
  fetch: withSupabase(
    { auth: 'user' },
    async (request, { supabase, supabaseAdmin, userClaims }) =>
      handleDeleteAccount({
        body: await request.json().catch(() => null),
        deleteUser: (id) => supabaseAdmin.auth.admin.deleteUser(id),
        leaveApp: async (app) => supabase.rpc('leave_app', { app_id: app }),
        userId: userClaims?.id,
      }),
  ),
};
