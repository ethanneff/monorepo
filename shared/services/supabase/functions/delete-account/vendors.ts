import { apps } from '../_shared/apps.ts';
import { getGoogleToken } from './googleToken.ts';
import { request, type Send, toJson, VendorError } from './request.ts';

type Input = {
  app: string;
  getSecret: (name: string) => string | undefined;
  send: Send;
  userId: string;
  wait: (time: number) => Promise<void>;
};

type Vendor = {
  forget: (person: {
    app: string;
    read: (name: string) => string;
    send: Send;
    userId: string;
  }) => Promise<unknown>;
  name: string;
};

/** Who knows an account's ID, by app. Each app promises to have it deleted there. */
const known = new Map([
  ['perfectday', ['RevenueCat']],
  ['stretch', ['Google Analytics', 'PostHog', 'RevenueCat']],
]);

/** The phone signs out by then, so nothing makes the person again. */
const SIGN_OUT_WAIT = 10_000;

/** How long to wait after each failed try. After the last, it is given up. */
const RETRY_WAITS = [5000, 20_000];

/**
Crashlytics and Sentry are not here: their reports don't say who it was, so
there is nothing to look for, and both delete them by themselves.
*/
const vendors: Vendor[] = [
  {
    forget: async ({ app, read, send, userId }) => {
      const property = read(`${app.toUpperCase()}_ANALYTICS_PROPERTY`);
      const token = await getGoogleToken(read('GOOGLE_DELETION_ACCOUNT'), send);
      return request(
        send,
        `https://analyticsadmin.googleapis.com/v1alpha/properties/${property}:submitUserDeletion`,
        toJson({ userId }, token),
      );
    },
    name: 'Google Analytics',
  },
  {
    // Every app shares one PostHog project, so this covers the person in all.
    forget: ({ read, send, userId }) =>
      request(
        send,
        `https://us.posthog.com/api/projects/${read('POSTHOG_PROJECT_ID')}/persons/bulk_delete/`,
        toJson(
          { delete_events: true, distinct_ids: [userId] },
          read('POSTHOG_DELETION_KEY'),
        ),
      ),
    name: 'PostHog',
  },
  {
    forget: ({ app, read, send, userId }) =>
      request(
        send,
        `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`,
        {
          headers: {
            Authorization: `Bearer ${read(`${app.toUpperCase()}_REVENUECAT_SECRET`)}`,
          },
          method: 'DELETE',
        },
        // It never knew the person, or already forgot them.
        [404],
      ),
    name: 'RevenueCat',
  },
];

const describe = (error: unknown) =>
  error instanceof VendorError || error instanceof MissingSecretError
    ? error.message
    : 'There was no answer';

class MissingSecretError extends Error {
  public constructor(name: string) {
    super(`The secret ${name} is missing`);
    this.name = 'MissingSecretError';
  }
}

const retry = async (
  action: () => Promise<unknown>,
  wait: Input['wait'],
  waits = RETRY_WAITS,
): Promise<void> => {
  try {
    await action();
  } catch (error) {
    const [next, ...rest] = waits;
    if (next === undefined) throw error;
    await wait(next);
    await retry(action, wait, rest);
  }
};

/**
Asks the vendors that can delete a person to do so. Never rejects: whatever a
vendor did not confirm is emailed to the owner, who deletes it by hand.
*/
export const forgetPerson = async ({
  app,
  getSecret,
  send,
  userId,
  wait,
}: Input): Promise<void> => {
  const asked = vendors.filter(({ name }) => known.get(app)?.includes(name));
  if (asked.length === 0) return;
  const appName = apps.get(app) ?? app;
  const read = (name: string) => {
    const value = getSecret(name);
    if (!value) throw new MissingSecretError(name);
    return value;
  };

  await wait(SIGN_OUT_WAIT);

  const results = await Promise.allSettled(
    asked.map(({ forget }) =>
      retry(async () => forget({ app, read, send, userId }), wait),
    ),
  );
  const failures = results.flatMap((result, index) =>
    result.status === 'rejected'
      ? [{ name: asked[index].name, reason: describe(result.reason) }]
      : [],
  );
  if (failures.length === 0) return;
  console.error('Vendors kept a deleted person', { app, failures, userId });

  const names = failures.map(({ name }) => name).join(', ');
  try {
    await request(
      send,
      'https://api.resend.com/emails',
      toJson(
        {
          from: `${appName} <${app}@${read('EMAIL_DOMAIN')}>`,
          subject: `Delete someone by hand in ${names}`,
          text: `Someone deleted their ${appName} account, but ${names} did not confirm it. Delete ${userId} there within 30 days.`,
          to: read('DELETION_EMAIL'),
        },
        read('RESEND_API_KEY'),
      ),
    );
  } catch (error) {
    console.error('The owner was not told', describe(error));
  }
};
