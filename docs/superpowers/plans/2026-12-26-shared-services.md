# Shared Services Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give all three mobile apps errors, analytics, login, purchases, updates, push, email and reminders through one vendor-neutral package.

**Architecture:** `@shared/services` exposes `createServices(config)`, which knows nothing about vendors. Each vendor is an adapter behind its own import path. Each app's `src/services.ts` picks adapters and passes its keys.

**Tech Stack:** Expo 58, React Native 0.88.2, TypeScript, Jest, pnpm workspaces, Supabase Edge Functions.

**Spec:** `docs/superpowers/specs/2026-12-26-shared-services-design.md`

## Global Constraints

- Branch `feat/shared-services` from `origin/master`.
- SDKs are `devDependencies` of `shared/services`, never `dependencies` or `peerDependencies`. Each app lists the SDKs it uses in `dependencies`.
- Exact versions, no ranges: `@sentry/react-native` 8.41.0, `posthog-react-native` 5.5.1 (already in Stretch), `@react-native-firebase/{app,analytics,crashlytics,messaging}` 27.2.0, `@supabase/supabase-js` 2.121.0, `react-native-purchases` 11.1.1 (v12 needs every native library on Swift Package Manager), `hot-updater` and `@hot-updater/{react-native,expo,supabase}` 1.2.12. Install `expo-build-properties` with `pnpm exec expo install`.
- Only publishable keys in `EXPO_PUBLIC_` variables. Read them as literal `process.env.EXPO_PUBLIC_X`; Expo does not replace dynamic lookups.
- `type`, not `interface`; arrow functions; named exports; no `export *`.
- Provider tests mock the SDK with a `jest.mock` factory.
- Package checks: `CI=true pnpm --filter <package> lint` and `CI=true pnpm --filter <package> test`. Repo check: `CI=true pnpm format`.
- Device checks run on a release build. Crashlytics is off in debug builds.

## Review Focus

1. The app launches signed out: PostHog and RevenueCat keep the same anonymous ID (Task 1).
2. One vendor throws: the other still receives the event and the app keeps running (Task 1).
3. A key is missing: development builds run without that service, production builds fail with the key's name (Task 4).
4. The person cancels a purchase: the result is `'cancelled'`, not an error (Task 6).
5. A phone changes hands between two accounts: the second user never gets the first user's pushes (Task 8).

## Needed from Ethan

| Before task | Needed                                                                                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4           | Sentry project and DSN; PostHog project key; Firebase project with iOS and Android apps, `google-services.json` and `GoogleService-Info.plist`; Xcode 26.2+ |
| 5           | Supabase project URL and publishable key, with asymmetric JWT signing keys on                                                                               |
| 6           | RevenueCat iOS and Android public keys, a `premium` entitlement, a sandbox tester                                                                           |
| 7           | A terminal session for `hot-updater init`, which is interactive                                                                                             |
| 8           | Apple push key uploaded to Firebase; a physical iPhone                                                                                                      |
| 9           | Resend API key and a verified sending domain                                                                                                                |

## File Structure

```
shared/services/src/
  types.ts                     provider and service types
  createServices.ts            builds services, fans out, links identity
  createServices.identity.ts   identity queue
  index.ts                     vendor-free exports only
  providers/                   one adapter per file, the only SDK imports
  testing/fakeProviders.ts     recording fakes
  check/ServicesCheck.tsx      screen with one button per service
apps/mobile-*/
  app.config.ts                fails production builds with missing keys
  .env.example
  src/env.ts                   reads EXPO_PUBLIC_ values
  src/services.ts              the only file that names vendors
  src/services.web.ts          createServices({})
  src/data/client.ts           the app's Supabase client
  supabase/                    migrations and the email and delete-account functions
```

---

### Task 1: Vendor-free core

**Files:**

- Create: `shared/services/{package.json,tsconfig.json,babel.config.js,jest.config.js,eslint.config.mjs}`, copied from `shared/store` and renamed
- Create: `shared/services/src/{types.ts,createServices.ts,createServices.identity.ts,index.ts,testing/fakeProviders.ts}`
- Test: `shared/services/src/__tests__/createServices.test.ts`

**Interfaces:**

- Produces:

```ts
export type Properties = Record<string, boolean | number | string>;
export type User = { email?: string; id: string };
type Result = Promise<void> | void;
type Linked = {
  identify?: (user: User) => Result;
  reset?: () => Result;
  start?: () => Result;
};
export type ErrorsProvider = Linked & {
  capture: (error: Error, context?: Properties) => void;
  testCrash?: () => void;
};
export type AnalyticsProvider = Linked & {
  screen: (name: string) => Result;
  setEnabled: (enabled: boolean) => Result;
  track: (event: string, properties?: Properties) => Result;
};
export type AuthProvider = {
  onChange: (listener: (user: null | User) => void) => () => void;
  sendCode: (email: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  signOut: () => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<User>;
};
export type Package = { id: string; price: string; title: string };
export type PurchasesProvider = Linked & {
  getPackages: () => Promise<Package[]>;
  hasAccess: (entitlement: string) => Promise<boolean>;
  purchase: (packageId: string) => Promise<'cancelled' | 'purchased'>;
  restore: () => Promise<void>;
};
export type UpdatesProvider = Linked & {
  apply: () => Promise<void>;
  check: () => Promise<'none' | 'required' | 'staged'>;
};
export type PushProvider = {
  register: () => Promise<'denied' | 'granted'>;
  unregister: () => Promise<void>;
};
export type EmailProvider = { send: (template: string) => Promise<void> };
export type Reminder = {
  body: string;
  hour: number;
  id: string;
  minute: number;
  title: string;
};
export type RemindersProvider = {
  cancel: (id: string) => Promise<void>;
  setDaily: (reminder: Reminder) => Promise<'denied' | 'granted'>;
};

export type ServicesConfig = {
  analytics?: AnalyticsProvider[];
  auth?: AuthProvider;
  email?: EmailProvider;
  errors?: ErrorsProvider[];
  purchases?: PurchasesProvider;
  push?: PushProvider;
  reminders?: RemindersProvider;
  updates?: UpdatesProvider;
};
export type Names = { email: string; entitlement: string; event: string };
export class ServiceNotConfiguredError extends Error {} // message: `${service} is not configured`
export const createServices: <N extends Names = Names>(
  config: ServicesConfig,
) => Services<N>;
```

- `Services<N>` has every key of `ServicesConfig`, always present, with the same methods minus `Linked`. It narrows `event`, `entitlement` and `template` to `N`, and adds `start(): () => void`, which returns a stop function. `errors.capture` accepts `unknown` and wraps non-`Error` values.
- `fakeProviders()` from `@shared/services/testing` returns `{ calls: string[], config: ServicesConfig, setUser(user: null | User): void }`. Calls read `'posthog.track:open'`-style, as `<name>.<method>:<first argument>`, using names `errorsA`, `errorsB`, `analyticsA`, `analyticsB`, `auth`, `purchases`, `push`, `updates`, `email`, `reminders`.

- [ ] **Step 1: Scaffold the package.** `exports`: `"."` to `./src/index.ts` and `"./testing"` to `./src/testing/fakeProviders.ts`. Its only workspace dependencies are the three `@tooling/*` dev dependencies. Run `pnpm install`.

- [ ] **Step 2: Write the failing tests** with these names and assertions:

```ts
it('sends one event to every analytics provider');
// track('open') -> calls contains 'analyticsA.track:open' and 'analyticsB.track:open'
it('keeps going when one provider throws or rejects');
// analyticsA.track throws; analyticsB still called; track() does not throw;
// the failure reaches errorsA.capture. Repeat with a rejected promise.
it('does not loop when an errors provider throws');
// errorsA.capture throws -> errorsB called once, errorsA called once
it('wraps values that are not errors');
// capture('nope') -> provider receives an Error with message 'nope'
it('does not reset on a signed-out launch');
// start(); setUser(null) -> no '.reset' in calls
it('identifies a user once across token refreshes');
// setUser({ id: '1' }) twice -> one 'analyticsA.identify'
it('resets when a signed-in user signs out');
// setUser({ id: '1' }); setUser(null) -> one reset each for errors, analytics, purchases
it('finishes one identity change before starting the next');
// purchases.identify for user 1 is slow; setUser(1), setUser(2) -> identify order is 1, 2
it('waits for a pending identity change before checking access');
// slow purchases.identify; hasAccess('premium') resolves after it
it('unregisters push before signing out');
// auth.signOut() -> 'push.unregister' precedes 'auth.signOut'
it('still signs out when push unregister fails');
it('unregisters push before deleting the account');
// auth.deleteAccount() -> 'push.unregister' precedes 'auth.deleteAccount'
it('reports a failed account deletion to the caller'); // provider rejects -> deleteAccount rejects
it('does nothing for passive services that are left out');
// createServices({}): track, screen, capture do not throw;
// hasAccess -> false; updates.check -> 'none'
it('rejects active calls to services that are left out');
// sendCode, deleteAccount, purchase, register, send, setDaily -> ServiceNotConfiguredError
```

- [ ] **Step 3: Run them.** `CI=true pnpm --filter @shared/services test`. Expected: FAIL, `createServices` not found.

- [ ] **Step 4: Implement.** `start()` calls every provider's `start` first, then subscribes to `auth.onChange`. Identity changes run through one promise chain that never rejects. When an errors provider itself fails, use `console.warn`.

- [ ] **Step 5: Run lint and test for `@shared/services`.** Expected: PASS.

- [ ] **Step 6: Commit.** `feat(services): add vendor-neutral services core`

---

### Task 2: Lint boundary

**Files:**

- Modify: `tooling/eslint/src/eslint.base.mjs`

**Interfaces:**

- Produces: SDK imports are errors everywhere except `src/providers/**`. `@shared/services/*` imports are errors except in `src/services.ts` and `src/data/client.ts`.

- [ ] **Step 1: Replace the stale `@react-native-firebase/*` pattern** in `no-restricted-imports` with two groups:
  - `@sentry/*`, `posthog-*`, `@react-native-firebase/*`, `@supabase/*`, `react-native-purchases*`, `@hot-updater/*`, `resend`. Message: `Use the app's services instead.`
  - `@shared/services/*`, `!@shared/services/testing`, `!@shared/services/check`. Message: `Set up vendors in src/services.ts only.`

- [ ] **Step 2: Add a last config block** with `files: ['**/src/providers/**', '**/src/services.ts', '**/src/data/client.ts']` that turns `no-restricted-imports` off.

- [ ] **Step 3: Prove it.** Temporarily add `import PostHog from 'posthog-react-native';` to `apps/mobile-stretch/src/App.tsx` and run `CI=true pnpm --filter @apps/mobile-stretch lint`. Expected: FAIL with `Use the app's services instead.` Remove the line. Expected: PASS.

- [ ] **Step 4: Run `CI=true pnpm lint`.** Expected: every package passes.

- [ ] **Step 5: Commit.** `chore(eslint): keep vendor sdks behind shared services`

---

### Task 3: Errors and analytics adapters

**Files:**

- Create: `shared/services/src/providers/{sentry,crashlytics,posthog,firebaseAnalytics}.ts`
- Test: `shared/services/src/providers/__tests__/{sentry,crashlytics,posthog,firebaseAnalytics}.test.ts`
- Modify: `shared/services/package.json` (dev dependencies; exports `./sentry`, `./crashlytics`, `./posthog`, `./firebase-analytics`)

**Interfaces:**

- Consumes: `ErrorsProvider`, `AnalyticsProvider` from Task 1.
- Produces:

```ts
export const sentry: (options: {
  dsn: string;
  environment: string;
}) => ErrorsProvider;
export const crashlytics: () => ErrorsProvider;
export const posthog: (options: {
  host?: string;
  key: string;
}) => AnalyticsProvider;
export const firebaseAnalytics: () => AnalyticsProvider;
```

- [ ] **Step 1: Write the failing tests:**

```ts
// sentry
it('leaves native crashes to crashlytics');
// start() -> init called with { dsn, environment, enableNativeCrashHandling: false }
it('sends context as extra data');
// capture(error, { screen: 'Home' }) -> captureException(error, { extra: { screen: 'Home' } })
it('sets the user by id only'); // setUser({ id: '1' }), no email; reset -> setUser(null)
// crashlytics
it('records context before the error'); // setAttributes with string values, then recordError
it('clears the user on reset'); // setUserId(instance, '')
// posthog
it('does not create a client until start');
it('identifies by id only'); // identify('1')
it('opts out and back in with setEnabled');
// firebaseAnalytics
it('converts booleans and shortens long text');
// track('done', { ok: true, note: 'x'.repeat(150) })
// -> logEvent(instance, 'done', { ok: 'true', note: 'x'.repeat(100) })
it('logs screens'); // logEvent(instance, 'screen_view', { screen_name: 'Home', screen_class: 'Home' })
```

- [ ] **Step 2: Run them.** Expected: FAIL, modules not found.

- [ ] **Step 3: Implement.** Use Firebase's modular functions (`getCrashlytics`, `recordError`, `setAttributes`, `getAnalytics`, `logEvent`). `crashlytics().testCrash` calls `crash(getCrashlytics())`. PostHog runs with `captureAppLifecycleEvents: true`.

- [ ] **Step 4: Run lint and test for `@shared/services`.** Expected: PASS.

- [ ] **Step 5: Commit.** `feat(services): add error and analytics adapters`

---

### Task 4: Stretch on errors and analytics

This proves the native setup. **Stop here and report if the iOS build fails with dynamic frameworks;** every later Firebase step depends on it.

**Files:**

- Create: `apps/mobile-stretch/{app.config.ts,.env.example,google-services.json,GoogleService-Info.plist}`
- Create: `apps/mobile-stretch/src/{env.ts,services.ts,services.web.ts}`
- Create: `shared/services/src/check/ServicesCheck.tsx` (export `./check`)
- Modify: `apps/mobile-stretch/{app.json,package.json,index.tsx,src/navigation/index.tsx}`, `.gitignore` (allow `.env.example`)
- Test: `apps/mobile-stretch/src/__tests__/{env,appConfig}.test.ts`, `shared/services/src/check/__tests__/ServicesCheck.test.tsx`

**Interfaces:**

- Produces:
  - `env.ts`: `export const env = { environment, posthogKey, sentryDsn }`, each `string | undefined` except `environment`, which defaults to `'development'`.
  - `services.ts`: `export const services = createServices<{ email: 'welcome'; entitlement: 'premium'; event: 'services_checked' }>({ ... })`. An adapter that needs a key is included only when its key is set.
  - `ServicesCheck: (props: { services: Services }) => JSX.Element`, with buttons `Send event`, `Send error` and `Crash app`. Later tasks add buttons.

- [ ] **Step 1: Write the failing tests:**

```ts
// appConfig
it('names every missing key in a production build');
// EXPO_PUBLIC_ENVIRONMENT=production, no other keys
// -> throws /EXPO_PUBLIC_SENTRY_DSN.*EXPO_PUBLIC_POSTHOG_KEY/
it('allows missing keys in development'); // does not throw
// ServicesCheck
it('sends a test event'); // press 'Send event' -> calls contains 'analyticsA.track:services_checked'
it('shows the message when an action fails');
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement the files.** `app.config.ts` receives the `app.json` config and returns it unchanged after the key check. Call `services.start()` in `index.tsx` before `registerRootComponent`. Register the `ServicesCheck` route only when `env.environment !== 'production'`.

- [ ] **Step 4: Update `app.json`.** Set both `googleServicesFile` paths. Add these plugins:

```json
"@react-native-firebase/app",
["@react-native-firebase/analytics", { "ios": { "withoutAdIdSupport": true } }],
"@react-native-firebase/crashlytics",
["@sentry/react-native", { "organization": "<sentry org>", "project": "<sentry project>" }],
["expo-build-properties", { "ios": { "useFrameworks": "dynamic" } }]
```

`SENTRY_AUTH_TOKEN` stays in the shell, never in the repo.

- [ ] **Step 5: Run lint and test for both packages, then `CI=true pnpm format`.** Expected: PASS.

- [ ] **Step 6: Build a release on each platform** from `apps/mobile-stretch`: `pnpm build:mobile`, then `pnpm exec expo run:ios --configuration Release` and `pnpm exec expo run:android --variant release`. Expected: both launch.

- [ ] **Step 7: Check delivery on both platforms.** `Send event` appears in PostHog and Firebase. `Send error` appears in Sentry and Crashlytics. `Crash app`, then relaunch, appears once in Crashlytics and not in Sentry. If Android still sends the crash to Sentry, record it in the spec and ask Ethan which tool should own Android crashes.

- [ ] **Step 8: Check the other apps stay clean.** In `apps/mobile-mindloop`, run `pnpm exec expo-modules-autolinking react-native-config --platform ios --json`. Expected: no Sentry, Firebase or PostHog.

- [ ] **Step 9: Commit.** `feat(stretch): add error reporting and analytics`

---

### Task 5: Login

**Files:**

- Create: `shared/services/src/providers/supabase.ts` (export `./supabase`), `apps/mobile-stretch/src/data/client.ts`
- Modify: Stretch `env.ts`, `services.ts`, `app.config.ts`, `.env.example`, `package.json`; `ServicesCheck.tsx`
- Test: `shared/services/src/providers/__tests__/supabase.test.ts`

**Interfaces:**

- Produces:

```ts
export const createSupabase: <Database>(options: {
  key: string;
  url: string;
}) => SupabaseClient<Database>;
export const supabaseAuth: (client: SupabaseClient) => AuthProvider;
```

- `client.ts` exports `supabase`, or `undefined` when its keys are missing. App queries import it from there.

- [ ] **Step 1: Write the failing tests:**

```ts
it('sends a code'); // signInWithOtp({ email })
it('verifies an email code'); // verifyOtp({ email, token: code, type: 'email' }) -> { id, email }
it('throws when supabase returns an error'); // { error } -> rejects with that error
it('reports the user and null on auth changes');
it('refreshes sessions only in the foreground');
// AppState 'active' -> startAutoRefresh; 'background' -> stopAutoRefresh
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Store the session in an MMKV instance with id `supabase-auth`. Use `autoRefreshToken: true`, `persistSession: true`, `detectSessionInUrl: false`. Call `onChange` listeners outside Supabase's own callback (`setTimeout(..., 0)`), since awaiting Supabase calls inside it can deadlock.

- [ ] **Step 4: Wire Stretch** with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. In the Supabase email template, show `{{ .Token }}`. Add an email field, a code field and `Sign out` to `ServicesCheck`.

- [ ] **Step 5: Run checks, then try it on a device.** Sign in, restart the app and confirm you are still signed in. PostHog shows the user ID. After sign-out, new events use a new anonymous ID.

- [ ] **Step 6: Commit.** `feat(stretch): add sign-in with supabase`

---

### Task 6: Purchases

**Files:**

- Create: `shared/services/src/providers/revenuecat.ts` (export `./revenuecat`)
- Modify: Stretch `env.ts`, `services.ts`, `app.config.ts`, `.env.example`, `package.json`; `ServicesCheck.tsx`
- Test: `shared/services/src/providers/__tests__/revenuecat.test.ts`

**Interfaces:**

- Produces: `export const revenuecat: (options: { androidKey: string; iosKey: string }) => PurchasesProvider;`

- [ ] **Step 1: Write the failing tests:**

```ts
it('configures with the key for this platform');
it('reports access from active entitlements'); // entitlements.active.premium -> true, missing -> false
it('returns cancelled when the person backs out'); // error with userCancelled: true -> 'cancelled'
it('throws other purchase errors');
it('throws for a package that is not offered'); // purchase('nope') -> Error 'Unknown package: nope'
it('does not log out an anonymous user'); // isAnonymous -> true: logOut not called
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** `getPackages` maps `offerings.current?.availablePackages` and returns `[]` with no offering. `identify` calls `Purchases.logIn(user.id)`.

- [ ] **Step 4: Wire Stretch** with `EXPO_PUBLIC_REVENUECAT_IOS_KEY` and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`. Add a button per package, `Restore` and a `premium` status line to `ServicesCheck`.

- [ ] **Step 5: Run checks, then make a sandbox purchase.** `premium` turns on, and RevenueCat shows the purchase under the Supabase user ID.

- [ ] **Step 6: Commit.** `feat(stretch): add purchases with revenuecat`

---

### Task 7: Over-the-air updates

**Files:**

- Create: `shared/services/src/providers/hotUpdater.ts` (export `./hot-updater`), `apps/mobile-stretch/hot-updater.config.ts`
- Modify: Stretch `app.json`, `package.json` (remove `expo-updates`), `env.ts`, `services.ts`, `app.config.ts`, `.env.example`, `index.tsx`; `ServicesCheck.tsx`; `.gitignore` if `init` creates new secret files
- Test: `shared/services/src/providers/__tests__/hotUpdater.test.ts`

**Interfaces:**

- Produces: `export const hotUpdater: (options: { baseURL: string; key: string }) => UpdatesProvider;`

- [ ] **Step 1: Write the failing tests:**

```ts
it('returns none when there is no update'); // checkForUpdate -> null
it('downloads an update and returns staged');
it('returns required for a forced update'); // shouldForceUpdate: true
it('throws when the download fails'); // updateBundle -> false
it('checks by fingerprint'); // checkForUpdate({ updateStrategy: 'fingerprint' })
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement** with `HotUpdater.init({ baseURL, requestHeaders: { 'x-api-key': key } })`, called once when the adapter is created.

- [ ] **Step 4: Set up Stretch.** Remove `expo-updates`, then have Ethan run `pnpm exec hot-updater init` and choose Expo and Supabase. Use `updateStrategy: 'fingerprint'` and the `@hot-updater/expo` plugin with `"channel": "production"`. Add source map upload as described at https://hot-updater.dev/docs/integration-plugins/sentry.md. Confirm `.env.hotupdater` is ignored: `git check-ignore apps/mobile-stretch/.env.hotupdater`.

- [ ] **Step 5: Check on launch.** After `services.start()`, `index.tsx` calls `updates.check()`, calls `updates.apply()` only for `'required'`, and sends failures to `errors.capture`. The app must render without waiting for it.

- [ ] **Step 6: Run checks, then prove it on a release build.** Change visible text and deploy. The first launch shows the old text and the second shows the new text. Roll back and confirm the old text returns. An error sent from the updated bundle shows readable file names in Sentry.

- [ ] **Step 7: Commit.** `feat(stretch): replace expo-updates with hot updater`

---

### Task 8: Push notifications

**Files:**

- Create: `shared/services/src/providers/messaging.ts` (export `./messaging`), `apps/mobile-stretch/src/data/pushTokens.ts`, `apps/mobile-stretch/supabase/migrations/<timestamp>_push_tokens.sql`
- Modify: Stretch `app.json`, `services.ts`, `package.json`; `ServicesCheck.tsx`
- Test: `shared/services/src/providers/__tests__/messaging.test.ts`

**Interfaces:**

- Produces: `export const messaging: (options: { removeToken: (token: string) => Promise<void>; saveToken: (token: string) => Promise<void> }) => PushProvider;`
- `pushTokens.ts` exports `saveToken` and `removeToken`, which call the database functions below.

- [ ] **Step 1: Write the failing tests:**

```ts
it('saves the token after permission is granted');
it('returns denied without asking for a token');
it('asks for notification permission on android 13 and later');
// Platform.Version 33 -> PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS')
it('saves a refreshed token'); // onTokenRefresh -> saveToken(new token)
it('invalidates the token even when removal fails');
// removeToken rejects -> deleteToken still called
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement the adapter.**

- [ ] **Step 4: Write the migration.** One phone belongs to one user, so saving a token takes it from any previous owner:

```sql
create table public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now()
);
alter table public.push_tokens enable row level security;

create function public.save_push_token(new_token text) returns void
language sql security definer set search_path = '' as $$
  insert into public.push_tokens (token, user_id)
  values (new_token, auth.uid())
  on conflict (token) do update
    set user_id = excluded.user_id, updated_at = now();
$$;

create function public.remove_push_token(old_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens
  where token = old_token and user_id = auth.uid();
$$;

revoke execute on function public.save_push_token(text), public.remove_push_token(text) from public, anon;
grant execute on function public.save_push_token(text), public.remove_push_token(text) to authenticated;
```

- [ ] **Step 5: Update `app.json`.** Add iOS entitlement `aps-environment` and the `@react-native-firebase/messaging` plugin. Add `Turn on notifications` to `ServicesCheck`.

- [ ] **Step 6: Run checks, then test on a physical iPhone and an Android device.** With the app in the background, a Firebase console test push arrives. Sign in as a second user, register, and confirm `push_tokens` has one row for the phone, owned by the second user.

- [ ] **Step 7: Commit.** `feat(stretch): add push notifications`

---

### Task 9: Email

**Files:**

- Create: `apps/mobile-stretch/supabase/functions/send-email/{index.ts,handler.ts,templates.ts}`
- Modify: `shared/services/src/providers/supabase.ts`; Stretch `services.ts`, `tsconfig.json` (exclude `supabase/functions/*/index.ts`); `knip.json` (ignore `**/supabase/functions/**`); `ServicesCheck.tsx`
- Test: `apps/mobile-stretch/supabase/functions/send-email/__tests__/handler.test.ts`, `shared/services/src/providers/__tests__/supabase.test.ts`

**Interfaces:**

- Produces:

```ts
export const supabaseEmail: (client: SupabaseClient) => EmailProvider; // invokes 'send-email' with { template }
export const handleSendEmail: (input: {
  apiKey: string;
  body: unknown;
  fetch: typeof fetch;
  from: string;
  user: { email?: string; id: string };
}) => Promise<Response>;
```

- [ ] **Step 1: Write the failing tests:**

```ts
it('sends to the signed-in user and ignores any recipient in the body');
// body { template: 'welcome', to: 'other@x.com' } -> Resend 'to' is user.email
it('rejects an unknown template'); // 400, fetch not called; also for body null and template 'constructor'
it('rejects a user without an email'); // 400
it('sends each template at most once a day per user');
// header 'Idempotency-Key': 'welcome/<user id>'
it('returns 502 when resend fails, without leaking its response');
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** `handler.ts` has no Deno imports so Jest can run it. `index.ts` wraps it with `withSupabase({ auth: 'user' })` from `npm:@supabase/server@1`, reading `RESEND_API_KEY` and `EMAIL_FROM` from function secrets.

- [ ] **Step 4: Deploy.** Keep JWT verification on: `supabase functions deploy send-email`. Set the two secrets. Set Resend as the project's SMTP provider so sign-in codes use it too.

- [ ] **Step 5: Run checks, then try it.** `Send welcome email` arrives at the signed-in address. A request without a session gets 401. `grep -r "RESEND" apps/mobile-stretch/src shared` finds nothing.

- [ ] **Step 6: Commit.** `feat(stretch): send email through supabase and resend`

---

### Task 10: Account deletion

**Files:**

- Create: `apps/mobile-stretch/supabase/functions/delete-account/{index.ts,handler.ts}`
- Modify: `shared/services/src/providers/supabase.ts`, `ServicesCheck.tsx`
- Test: `apps/mobile-stretch/supabase/functions/delete-account/__tests__/handler.test.ts`, `shared/services/src/providers/__tests__/supabase.test.ts`

**Interfaces:**

- Consumes: `AuthProvider.deleteAccount` from Task 1.
- Produces: `export const handleDeleteAccount: (input: { deleteUser: (id: string) => Promise<{ error: unknown }>; userId: string | undefined }) => Promise<Response>;`

- [ ] **Step 1: Write the failing tests:**

```ts
// handler
it('deletes only the signed-in user'); // deleteUser called with userId -> 200
it('rejects a request without a user'); // 401, deleteUser not called
it('returns 500 when deletion fails, without leaking the reason');
// supabaseAuth
it('clears the local session after deletion');
// functions.invoke('delete-account'), then auth.signOut({ scope: 'local' })
it('stays signed in when deletion fails'); // invoke error -> rejects, signOut not called
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** `index.ts` uses `withSupabase({ auth: 'user' })` and passes `ctx.supabaseAdmin.auth.admin.deleteUser`. The user ID comes only from `ctx.userClaims`, never from the request body. App tables must reference `auth.users` with `on delete cascade`.

- [ ] **Step 4: Deploy and try it.** Add `Delete account`, with a confirmation, to `ServicesCheck`. After deletion the user is gone from Supabase along with their `push_tokens` rows, and the app is signed out.

- [ ] **Step 5: Commit.** `feat(stretch): add account deletion`

---

### Task 11: Reminders

**Files:**

- Create: `shared/services/src/providers/expoNotifications.ts` (export `./expo-notifications`)
- Modify: Stretch `app.json`, `package.json`, `services.ts`; `ServicesCheck.tsx`
- Test: `shared/services/src/providers/__tests__/expoNotifications.test.ts`

**Interfaces:**

- Consumes: `Reminder`, `RemindersProvider` from Task 1.
- Produces: `export const expoNotifications: () => RemindersProvider;`

- [ ] **Step 1: Write the failing tests:**

```ts
it('schedules a daily reminder under its own id');
// scheduleNotificationAsync({ identifier: 'daily', content: { title, body },
//   trigger: { type: 'daily', hour: 9, minute: 0, channelId: 'reminders' } })
it('creates the android channel before asking permission');
it('returns denied without scheduling');
it('cancels by id');
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** Reusing an ID replaces the earlier reminder, so changing the time never leaves two.

- [ ] **Step 4: Run checks, then try it on both platforms.** Add `Remind me in 2 minutes` and `Cancel reminder` to `ServicesCheck`. The reminder arrives with the app closed. Repeat the Task 8 push test, since both libraries handle notifications.

- [ ] **Step 5: Commit.** `feat(stretch): add daily reminders`

---

### Task 12: MindLoop and Legacy

**Files:**

- Create and modify, in each app: the same files as Stretch
- Create: `shared/services/README.md`
- Modify: `README.MD` (tick `supabase`, `auth`, `revenuecat`, `sentry`, `posthog`)

- [ ] **Step 1: Write `shared/services/README.md`** with three short sections: add services to an app, call a service, replace a vendor. Use Stretch as the worked example.

- [ ] **Step 2: Set up MindLoop by following only that README.** Fix the README wherever it falls short. Each app gets its own keys, Firebase files and Supabase project.

- [ ] **Step 3: Repeat Task 4 Step 7 and the device check of Tasks 5 to 11 in MindLoop,** using `ServicesCheck`.

- [ ] **Step 4: Commit.** `feat(mindloop): add shared services`

- [ ] **Step 5: Do the same for Legacy.** Its README promises that stories stay private, so never put story text, titles or family names in event properties or error context.

- [ ] **Step 6: Run `CI=true pnpm lint`, `CI=true pnpm test` and `CI=true pnpm format`.** Expected: PASS.

- [ ] **Step 7: Commit.** `feat(legacy): add shared services`
