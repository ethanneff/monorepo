import { apps } from '../_shared/apps.ts';
import { fail, getText } from '../_shared/http.ts';

type Input = {
  body: unknown;
  deleteUser: (id: string) => Promise<{ error: unknown }>;
  /** Deletes the user's data in one app. `data` is true while another app needs the login. */
  leaveApp: (app: string) => Promise<{ data: unknown; error: unknown }>;
  userId: string | undefined;
};

/** Deletes one app's data, and the login too once no app uses it. */
export const handleDeleteAccount = async ({
  body,
  deleteUser,
  leaveApp,
  userId,
}: Input) => {
  if (!userId) return fail(401, 'Sign in first');
  const app = getText(body, 'app');
  if (!apps.has(app)) return fail(400, 'Unknown app');

  const { data: isLoginNeeded, error: leaveError } = await leaveApp(app);
  if (leaveError || typeof isLoginNeeded !== 'boolean') {
    console.error('Leaving the app failed', leaveError);
    return fail(500, 'The account could not be deleted');
  }
  if (isLoginNeeded) return Response.json({ deleted: true });

  const { error } = await deleteUser(userId);
  if (error) {
    console.error('Account deletion failed', error);
    return fail(500, 'The account could not be deleted');
  }
  return Response.json({ deleted: true });
};
