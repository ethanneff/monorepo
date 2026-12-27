import { templates } from './templates.ts';

type Input = {
  apiKey: string;
  appName: string;
  body: unknown;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  from: string;
  user: { email?: string; id: string };
};

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

const getTemplateName = (body: unknown) =>
  typeof body === 'object' &&
  body !== null &&
  'template' in body &&
  typeof body.template === 'string'
    ? body.template
    : '';

/** Sends a known template to the signed-in user, never to an address in the request. */
export const handleSendEmail = async ({
  apiKey,
  appName,
  body,
  fetch: send,
  from,
  user,
}: Input) => {
  const name = getTemplateName(body);
  const template = templates.get(name);
  if (!template) return fail(400, 'Unknown template');
  if (!user.email) return fail(400, 'This account has no email');

  const response = await send('https://api.resend.com/emails', {
    body: JSON.stringify({ ...template(appName), from, to: user.email }),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      // Resend drops repeats of the same key for 24 hours.
      'Idempotency-Key': `${name}/${user.id}`,
    },
    method: 'POST',
  });
  if (!response.ok) {
    console.error('Resend failed', response.status, await response.text());
    return fail(502, 'The email could not be sent');
  }
  return Response.json({ sent: true });
};
