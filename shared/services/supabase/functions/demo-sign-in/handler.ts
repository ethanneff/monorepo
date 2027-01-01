import { apps } from '../_shared/apps.ts';
import { fail, getText } from '../_shared/http.ts';

type Input = {
  body: unknown;
  getSecret: (name: string) => string | undefined;
  /** Makes a sign-in that works once, and says whether the account is made up. */
  makeToken: (
    email: string,
  ) => Promise<undefined | { isDemo: boolean; token: string }>;
  /** Counts this try. `false` means there were too many lately. */
  takeTry: () => Promise<boolean>;
};

/** What the app's own code field takes. */
const CODE = /^\d{6}$/u;

/** Takes as long for a near miss as for a wild guess. */
const isSame = (one: string, other: string) => {
  const [a, b] = [one, other].map((text) => new TextEncoder().encode(text));
  let difference = a.length ^ b.length;
  for (const [index, value] of b.entries()) {
    difference |= value ^ (a[index] ?? 0);
  }
  return difference === 0;
};

/**
Lets the people who review an app sign in with a code that stays the same. Only
the address in `<APP>_DEMO_EMAIL` can, with the code in `<APP>_DEMO_CODE`, and
only while its account is marked as made up. Every refusal looks the same.
*/
export const handleDemoSignIn = async ({
  body,
  getSecret,
  makeToken,
  takeTry,
}: Input) => {
  const refuse = () => fail(403, 'This code does not work');

  const app = getText(body, 'app');
  if (!apps.has(app)) return refuse();
  const demoEmail = getSecret(`${app.toUpperCase()}_DEMO_EMAIL`);
  const demoCode = getSecret(`${app.toUpperCase()}_DEMO_CODE`);
  if (!demoEmail || !demoCode || !CODE.test(demoCode)) return refuse();

  const email = getText(body, 'email').trim().toLowerCase();
  if (email !== demoEmail.trim().toLowerCase()) return refuse();
  if (!(await takeTry())) return refuse();
  if (!isSame(getText(body, 'code'), demoCode)) return refuse();

  const link = await makeToken(email);
  return link?.isDemo ? Response.json({ token: link.token }) : refuse();
};
