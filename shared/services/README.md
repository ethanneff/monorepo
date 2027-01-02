# Shared services

Errors, analytics, login, purchases, updates, push, email and reminders for the mobile apps. App code uses `services.*` and never names a vendor. Each app picks its vendors and keys in `src/services.ts`.

| Job         | Vendor adapters                             | Calls                                                                                      |
| ----------- | ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `errors`    | `crashlytics`, `sentry`                     | `capture`, `testCrash`                                                                     |
| `analytics` | `firebase-analytics`, `posthog`             | `track`, `screen`, `setEnabled`, `forget`                                                  |
| `auth`      | `supabase`                                  | `sendCode`, `verifyCode`, `onChange`, `signOut`, `deleteAccount`                           |
| `email`     | `supabase` (a server function calls Resend) | `send`                                                                                     |
| `purchases` | `revenuecat`                                | `getPackages`, `purchase`, `restore`, `hasAccess`, `getSubscription`, `manage`, `onChange` |
| `updates`   | `hot-updater`                               | `check`, `apply`                                                                           |
| `push`      | `messaging` (Firebase Cloud Messaging)      | `register`, `unregister`                                                                   |
| `reminders` | `expo-notifications`                        | `setDaily`, `setOnce`, `plan`, `cancel`, `cancelAll`, `getPermission`, `onOpen`            |

## Call a service

```ts
import { services } from '@/services';

services.analytics.track('challenge_done', { category: 'social' });
services.errors.capture(error, { screen: 'Home' });
const hasPremium = await services.purchases.hasAccess('premium');
```

- Add new event, entitlement and email names to the app's `src/services.types.ts`.
- Analytics and errors never throw. Handle rejections from `auth`, `purchases`, `push`, `email`, `reminders` and `updates`.
- Show a trial only when a package has `trialDays`. It is left out when the person has used the trial or the store can't say. A trial counted in months shows 28 days for each, so it never promises too many.
- Take the price from `price`, which the store formats. Use `amount` only for sums, such as the price per month.
- After someone cancels, `getSubscription()` stays `isActive` with `willRenew: false` until `endsAt`. A failed payment also turns `willRenew` off, so check `paymentFailed` first: that person did not leave. The store can try the card for 60 days, so never promise that nothing will be charged. `manage('payment')` opens the page where they change the card.
- `isRefunded` tells money given back apart from a plan that ended.
- `hasAccess()` and `getSubscription()` reject when the phone is offline and its saved data can't tell whether a plan renewed. Never treat a rejection as "not subscribed".
- `purchases` rejects with `OfflineError` when the phone has no connection. Report anything else.
- `purchases.purchase()` answers `pending` when a bank, a parent, or a cash payment has to say yes first. Say that it has started. `onChange` calls back when access arrives.
- Call `analytics.setEnabled(false)` before `services.start()` for someone who opted out, so PostHog is never contacted. A choice made later works too. See [Start quietly](#start-quietly) for what the vendors send by themselves.
- Call `analytics.forget()` when someone else may use the phone next. It turns counting off and removes this copy's IDs.
- Purchases are linked to the person in PostHog, with or without an account, until they opt out. RevenueCat's PostHog connection uses the link. It sends the purchases of people who opted out too, so an app that promises them silence sets `isLinkedToAnalytics: false` and doesn't connect the two.
- `reminders.setOnce()` rejects a time that has passed. Start related reminder IDs with the same prefix, such as `trial:`, so `cancelAll('trial:')` removes them together.
- `reminders.getPermission()` never shows the phone's prompt. `unasked` means the prompt can still appear, which on Android includes people who said no once. `granted` means a reminder would show: someone who allows notifications but hides them all is `denied`.
- Give `reminders.setOnce()` the `clock` too when a reminder belongs to a time of day. It then comes at that time after a flight. That needs a native module in the app: copy `modules/local-reminders` from Oddquest.
- Reminders on Android can come a little late. Exact alarms need a permission that Google Play allows only for alarm clocks and calendars, so don't promise a minute.
- `wipe()` empties an MMKV file so nothing can be read in it. `clearAll()` leaves the old text in the file.
- `reminders.onOpen()` reports each tapped reminder's ID once, including the tap that started the app. Listen as soon as the app can show the page. Tapped pushes are not reported.
- Database queries are not here. Put them in the app's `src/data`, using the client from `src/data/client.ts`.
- The apps share one Supabase project, so a person has one login for all of them. Access is per app: see [Access to each app](#access-to-each-app).
- `auth.verifyCode()` rejects with `AccessDeniedError` when someone is blocked from this app.
- `auth.deleteAccount()` deletes this app's data. The login goes too once no app uses it, so the app's screen should say that other apps are not affected.
- Start an app's own table names with the app's name, such as `stretch_challenges`.
- Never put private content, such as a journal entry, in event properties or error context.

## Start quietly

Some vendors report each opening of the app by themselves, before the app can ask. An app that counts only people who said yes, like Oddquest, turns these off:

| Vendor             | By default                                                                                    | Turn it off with                                                                                                            |
| ------------------ | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Firebase Analytics | Counts from the first launch                                                                  | `analytics_auto_collection_enabled: false` in `firebase.json`                                                               |
| Firebase Messaging | Makes a token and an installation ID at launch. On Android it comes with `expo-notifications` | The plugin `@shared/services` in `app.json`. With `messaging`, also `messaging_auto_init_enabled: false` in `firebase.json` |
| Firebase Sessions  | Comes with Crashlytics. Reports each opening                                                  | The plugin `@shared/services` in `app.json`                                                                                 |
| Crashlytics        | Reports carry the account ID                                                                  | `crashlytics({ isAnonymous: true })`                                                                                        |
| Sentry             | Reports each opening. Reports carry the account ID                                            | `sentry({ isAnonymous: true })`, which also shortens web addresses                                                          |
| PostHog            | Counts from `start()`                                                                         | `analytics.setEnabled(false)` before it, and `posthog({ canForget: true })`                                                 |
| RevenueCat         | Is told the person's PostHog ID                                                               | `revenuecat({ isLinkedToAnalytics: false })`                                                                                |

Crashlytics still asks Google for its settings when the app opens, with an installation ID and the phone's model. That can't be turned off without losing reports.

## Add services to an app

Use `apps/mobile-stretch` as the example.

1. **Install.** Add `@shared/services` and only the SDKs the app uses to its `dependencies`. Expo builds in every native SDK the app depends on, so never move SDKs out of `devDependencies` in this package.
2. **Copy the setup files:**
   - `app.config.ts`, `plugins`, `metro.config.js`, `tsconfig.json`, `.env.example`
   - `src/config.ts`, `src/services.ts`, `src/services.types.ts`, `src/services.web.ts`, `src/data/client.ts`
   - `src/testing/Services.tsx`
   - `src/__tests__/appConfig.test.ts`
3. **Name the app.** Set `APP` in `src/services.ts` and add it to `supabase/functions/_shared/apps.ts` in this package, and to the `apps` table with a new migration. In `app.json`, set the Hot Updater channel to `<app>-production`. The channel is what keeps one app's updates away from another.
4. **Update `app.json`** with the service plugins, the two `googleServicesFile` paths and the push entitlement. Call `services.start()` in `index.tsx`. Show the Services screen only outside production. If the app hides its headers, copy the screen from Legacy, which clears the status bar.
5. **Create the vendor projects.** Each app gets its own Firebase, Sentry and RevenueCat projects. Every app uses the same Supabase, PostHog, Hot Updater and Resend. Name a project `eneff-<app>` when one app owns it, and `eneff-apps` when they share it. Save `google-services.json` and `GoogleService-Info.plist` in the app folder. Native builds fail without them. Git ignores both, so download them again from Firebase on a new computer.
6. **Fill in `.env.local`** from `.env.example`. Copy the PostHog, Supabase and Hot Updater values from another app. These values ship inside the app, so use public keys only.
7. **Set up Hot Updater.** The server is already running, so don't run `init` again. Remove `expo-updates`, then copy `hot-updater.config.ts` and `.env.hotupdater` from Oddquest. That second file holds a secret key with full database access, so never commit it. Run `pnpm exec hot-updater fingerprint create` whenever native code changes, and publish with `--channel <app>-production`.
8. **Set up purchases.** Until the app is in a store, use RevenueCat's Test Store key for both platforms. It works only in debug builds and crashes release builds on purpose, so leave both keys empty to test a release build. Add the In-App Purchase capability in Xcode. On Android, add the plugin `withSingleTop` as Oddquest does, because Expo's own launch mode cancels a purchase while someone approves it in their bank's app.
9. **Check it on a phone** or a simulator with a release build and the app's "Check services" button. Push needs a real iPhone, because Firebase skips it on the simulator. The button is hidden when `EXPO_PUBLIC_ENVIRONMENT` is `production`.

## The shared backend

This is already set up. All three apps use the same project, which fits Supabase's free plan. Free projects pause after a week without use.

Run these from the repo root:

- **Migrations:** `supabase link --workdir shared/services --project-ref <project>`, then `supabase db push --linked --workdir shared/services`. Hot Updater adds its own migrations to the same project. If the push says remote migrations are missing here, run `supabase migration fetch --workdir shared/services` first.
- **Functions:** `supabase functions deploy --workdir shared/services --project-ref <project>`. Set the `RESEND_API_KEY` and `EMAIL_DOMAIN` secrets. Each app sends from its name, such as `oddquest@<EMAIL_DOMAIN>`. Oddquest also has secrets for [deletion](#deleting-someone-at-the-vendors) and for [app reviewers](#let-app-reviewers-sign-in).
- **Sign-in email:** set Resend as the SMTP provider, and show `{{ .Token }}` in both "Confirm sign up" and "Magic link". Every app sends this same email, so don't name one app in it. Its text is in Oddquest's [launch checklist](../../apps/mobile-stretch/store/launch.md#server).
- **JWT signing keys:** use asymmetric keys, or the functions reject every user.

In PostHog, filter by the `App namespace` property to see one app.

### Test the rules

`supabase/__tests__` runs every migration in a real Postgres inside Jest, with no Docker and no network, so `pnpm test` and CI check who can read and write what. A new table without row security fails there. Tests elsewhere can use the same database: start the file with `/** @jest-environment @shared/services/testing/database-environment */` and call `openDatabase()` from `@shared/services/testing/database`.

To try the migrations on a whole local Supabase, start Docker, then run `pnpm dlx supabase start --workdir shared/services`, and `stop --no-backup` after it. It writes a config file and a `.temp` folder there. Don't commit those.

### Ask people to update

Each app asks the server about its version when it opens, and again when someone comes back after an hour. The table `app_versions` holds the answer, with a row for each app and platform. Change it in the Supabase dashboard, under Table editor. It works within an hour, and without a release.

| Column      | What it does                                                                          |
| ----------- | ------------------------------------------------------------------------------------- |
| `latest`    | Older versions suggest the update. People can put it off until the next one           |
| `minimum`   | Older versions only show how to update. Nothing else opens, also without a connection |
| `store_url` | `https://apps.apple.com/us/app/id<number>`, or `market://details?id=<package>`        |

Add the rows once the stores show the app:

```sql
insert into public.app_versions (app, platform, minimum, latest, store_url) values
  ('stretch', 'ios', '1.0.0', '1.0.0', 'https://apps.apple.com/us/app/id<number>'),
  ('stretch', 'android', '1.0.0', '1.0.0', 'market://details?id=com.eneff.oddquest');
```

- **Raise a number only once everyone can get that version in the store.** Both stores can take days to offer it to all phones. Someone who has to update and can't is locked out.
- Raise `minimum` only when old versions would break, such as before you delete a database function they use.
- To undo it, lower the number. People who were locked out get in when they come back to the app.
- To see which versions are still in use, and when an old one is gone:

  ```sql
  select app, platform, version, sum(checks) as checks
  from public.app_version_checks where day > current_date - 30
  group by 1, 2, 3 order by 1, 2, 3;
  ```

  It counts checks, not people, and holds nothing about who asked. A phone that wasn't opened in that time is missing.

- Every request to Supabase also carries `x-app-version` and `x-app-platform`. A database function reads them with `current_setting('request.headers', true)::json ->> 'x-app-version'`, to answer an old version in its own way.
- Hot Updater changes the code but not the version, so it doesn't count here.
- Only Oddquest asks so far. Another app needs its own `src/update`.

### Access to each app

The `app_access` table lists which apps each person can use. Signing in to an app adds its row. The database, not the app, enforces this.

- **Block someone from one app:** set `revoked_at` on their row in the Supabase dashboard. Their other apps keep working. Clear it to let them back in.
- **Protect every app table** like this, so it checks access and is emptied when someone deletes their account in that app:

```sql
create table public.stretch_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  app text not null generated always as ('stretch') stored,
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);
alter table public.stretch_challenges enable row level security;
grant select, insert, update, delete on public.stretch_challenges to authenticated;
create policy "own rows" on public.stretch_challenges to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('stretch')));
```

- **When sending pushes,** skip people whose `revoked_at` is set.
- **Anyone who can sign in can join any app** they aren't blocked from. For an invite-only app, stop `join_app` from adding rows for it and add them yourself. For paid features, check `purchases.hasAccess()`.

### Tables of Best Day Yet

```mermaid
erDiagram
  app_access ||--o| perfectday_profiles : has
  app_access ||--o{ perfectday_blocks : has
  app_access ||--o{ perfectday_reviews : has
  perfectday_blocks ||--o{ perfectday_steps : has
  perfectday_steps ||--o{ perfectday_ticks : "on a day"
  perfectday_reviews ||--o{ perfectday_review_choices : has
  perfectday_blocks ||--o{ perfectday_review_choices : "is about"
  perfectday_steps |o--o{ perfectday_review_choices : names
```

- `perfectday_push` saves changed rows and `perfectday_pull` gives what changed since the last look. Use them through `createSync` from `@shared/sync`.
- The newest `updated_at` of a row wins. On a tie the account's row stays, so a phone that fetches the same time takes the account's row over its own.
- A phone gives each change a later time than the row had before, even if its clock went back.
- Save no number that can be counted from ticks, such as a level.
- One row that the database refuses stops the whole push. Limit texts on the phone, and take out half emojis and letters without a code, as `clean` in Oddquest's `src/data/rows.ts` does.
- A new column needs a migration that changes the table and `perfectday_push`. Give it a default or allow it to be empty, so older versions of the app can still push.

### Deleting someone at the vendors

After `delete-account` removes someone's data here, it asks Google Analytics, PostHog, and RevenueCat to delete the person too. It answers the phone first, so a vendor that fails never stops a deletion. It tries each vendor three times, then emails the owner what to delete by hand.

An app opts in through `askingApps` in `supabase/functions/delete-account/vendors.ts`. Only Oddquest does. Its [launch checklist](../../apps/mobile-stretch/store/launch.md#server) says where to get each secret and how to set it.

| Secret                       | What it is for                                         |
| ---------------------------- | ------------------------------------------------------ |
| `DELETION_EMAIL`             | Where to write when a vendor didn't confirm a deletion |
| `POSTHOG_DELETION_KEY`       | PostHog, together with `POSTHOG_PROJECT_ID`            |
| `STRETCH_REVENUECAT_SECRET`  | RevenueCat                                             |
| `GOOGLE_DELETION_ACCOUNT`    | Google Analytics, for all apps that ask it             |
| `STRETCH_ANALYTICS_PROPERTY` | Which Google Analytics property is Oddquest's          |

- All apps share one PostHog project, so deleting an account in Oddquest also deletes what PostHog counted for that person in the other apps.
- Someone who still pays gets a new, empty record in RevenueCat the next time the store reports a payment.
- Crashlytics and Sentry are not asked. Oddquest's reports don't say who they are about.

**When someone asks by email,** which `eneff.com/oddquest/delete-account` offers, do the same by hand within 30 days:

1. Check that the email comes from the address of the account.
2. In the Supabase dashboard, find that address under Authentication and copy the user's ID.
3. Delete the row in `app_access` with that `user_id` and the app `stretch`. That deletes everything Oddquest stored. If the person has no other row there, delete the user too.
4. Delete the same ID in Google Analytics, PostHog, and RevenueCat.
5. Write back that it's done.

### Let app reviewers sign in

Apple and Google need an account that opens without a code by email. The function `demo-sign-in` gives one address per app a code that stays the same:

- It is off unless `<APP>_DEMO_EMAIL` and `<APP>_DEMO_CODE` (six digits) are set.
- It opens only an account that the server marked with `is_demo`, so a wrong address in the secret opens nobody's real account.
- It allows 20 tries an hour, counted in `demo_tries`. Every refusal looks like a wrong code.
- The app needs nothing for it. `auth.verifyCode()` asks the function when a code is refused.

Fill the account with made-up data only. Oddquest does it with `scripts/demo-account.ts`.

## Replace a vendor

1. Add an adapter in `src/providers` that matches the job's type in `src/types.ts`, with tests, and list it under `exports` in `package.json`.
2. Swap it in each app's `src/services.ts`.
3. Swap the SDK in each app's `package.json`, and its plugin in `app.json`.
4. Add the new SDK to the restricted imports in `tooling/eslint/src/eslint.base.mjs`.

A swap that changes native code needs a store release. An over-the-air update can't deliver it.
