/// <reference types="node" />
// Makes the account that app stores review with, or fills it again: 60 days of
// made-up memories up to yesterday, and Oddquest+ for a year. Run it right before
// each submission. How: "The demo account" in store/launch.md.
import { createClient } from '@supabase/supabase-js';
// @ts-expect-error -- Node runs this file as it is, and needs the ending
import { makeDemo } from './demoDays.ts';

const YEAR = 365 * 24 * 60 * 60 * 1000;

const read = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is missing. See store/launch.md.`);
  return value;
};

type Answer = { data: unknown; error: null | { message: string } };

const check = (what: string, { error }: Answer) => {
  if (error) throw new Error(`${what}: ${error.message}`);
};

const email = read('STRETCH_DEMO_EMAIL').toLowerCase();
const url = read('EXPO_PUBLIC_SUPABASE_URL');
const revenuecatKey = read('STRETCH_REVENUECAT_SECRET');
const auth = { autoRefreshToken: false, persistSession: false };

const server = createClient(url, read('SUPABASE_SECRET_KEY'), { auth });
const person = createClient(url, read('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'), {
  auth,
});

const made = await server.auth.admin.createUser({
  // Only the server can set this. The fixed code opens no account without it.
  app_metadata: { is_demo: true },
  email,
  email_confirm: true,
});
if (made.error && made.error.code !== 'email_exists') {
  check('Making the account', made);
}

const { data: link, error } = await server.auth.admin.generateLink({
  email,
  type: 'magiclink',
});
if (error) throw new Error(`Signing in: ${error.message}`);
const { properties, user } = link;
if (user.app_metadata.is_demo !== true) {
  throw new Error(
    `${email} is a real person's account, and this would empty it. Pick an address that never signed in.`,
  );
}

// From here on as that person, the way the app does it, so the database's own
// rules hold and nobody else's rows can be reached.
check(
  'Signing in',
  await person.auth.verifyOtp({
    token_hash: properties.hashed_token,
    type: 'email',
  }),
);
check(
  'Emptying the account',
  await person.rpc('leave_app', { app_id: 'stretch' }),
);
check('Joining Oddquest', await person.rpc('join_app', { app_id: 'stretch' }));

const demo = makeDemo(Date.now());
check('Saving the days', await person.rpc('stretch_push', demo));

const customer = `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(user.id)}`;
const headers = {
  Authorization: `Bearer ${revenuecatKey}`,
  'Content-Type': 'application/json',
};
const requests: [string, RequestInit][] = [
  // Asking for a customer makes them.
  [customer, { headers }],
  [
    `${customer}/entitlements/premium/promotional`,
    {
      body: JSON.stringify({ end_time_ms: Date.now() + YEAR }),
      headers,
      method: 'POST',
    },
  ],
];
for (const [address, init] of requests) {
  const response = await fetch(address, init);
  if (!response.ok) {
    throw new Error(`RevenueCat answered ${response.status}`);
  }
}

await person.auth.signOut();
console.log(
  `${email} has ${demo.entries.length} memories, from ${demo.entries.at(-1)?.day} to ${demo.entries[0].day}, and Oddquest+ for a year.`,
);
