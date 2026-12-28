import { apps } from './apps.ts';
import { templates } from './templates.ts';

type Input = {
  apiKey: string;
  body: unknown;
  /** The verified domain that every app sends from. */
  domain: string;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  user: { email?: string; id: string };
};

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

const getText = (body: unknown, key: string) => {
  if (typeof body !== 'object' || body === null) return '';
  const value = new Map<string, unknown>(Object.entries(body)).get(key);
  return typeof value === 'string' ? value : '';
};

/** Sends a known template to the signed-in user, never to an address in the request. */
export const handleSendEmail = async ({
  apiKey,
  body,
  domain,
  fetch: send,
  user,
}: Input) => {
  const app = getText(body, 'app');
  const appName = apps.get(app);
  if (appName === undefined) return fail(400, 'Unknown app');
  const name = getText(body, 'template');
  const template = templates.get(name);
  if (!template) return fail(400, 'Unknown template');
  if (!user.email) return fail(400, 'This account has no email');

  const response = await send('https://api.resend.com/emails', {
    body: JSON.stringify({
      ...template(appName),
      from: `${appName} <${app}@${domain}>`,
      to: user.email,
    }),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      // Resend drops repeats of the same key for 24 hours.
      'Idempotency-Key': `${app}/${name}/${user.id}`,
    },
    method: 'POST',
  });
  if (!response.ok) {
    console.error('Resend failed', response.status, await response.text());
    return fail(502, 'The email could not be sent');
  }
  return Response.json({ sent: true });
};
