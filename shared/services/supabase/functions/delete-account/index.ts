import { withSupabase } from 'npm:@supabase/server@1';
import { handleDeleteAccount } from './handler.ts';

export default {
  fetch: withSupabase(
    { auth: 'user' },
    (_request, { supabaseAdmin, userClaims }) =>
      handleDeleteAccount({
        deleteUser: (id) => supabaseAdmin.auth.admin.deleteUser(id),
        userId: userClaims?.id,
      }),
  ),
};
