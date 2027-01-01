import { apps } from '../_shared/apps.ts';
import { fail, getText } from '../_shared/http.ts';

type Input = {
  body: unknown;
  deleteUser: (id: string) => Promise<{ error: unknown }>;
  /** Asks the vendors to delete the person too. Nothing here waits for them. */
  forgetPerson: (app: string, id: string) => void;
  /** Deletes the user's data in one app. `data` is true while another app needs the login. */
  leaveApp: (app: string) => Promise<{ data: unknown; error: unknown }>;
  userId: string | undefined;
};

/** An earlier try deleted the login, and its answer got lost. */
const isGone = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 'user_not_found';

/** Deletes one app's data, and the login too once no app uses it. */
export const handleDeleteAccount = async ({
  body,
  deleteUser,
  forgetPerson,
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
  forgetPerson(app, userId);
  if (isLoginNeeded) return Response.json({ deleted: true });

  const { error } = await deleteUser(userId);
  if (error && !isGone(error)) {
    console.error('Account deletion failed', error);
    return fail(500, 'The account could not be deleted');
  }
  return Response.json({ deleted: true });
};
