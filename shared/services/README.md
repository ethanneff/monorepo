# Shared services

Errors, analytics, login, purchases, updates, push, email and reminders for the mobile apps. App code uses `services.*` and never names a vendor. Each app picks its vendors and keys in `src/services.ts`.

| Job         | Vendor adapters                             |
| ----------- | ------------------------------------------- |
| `errors`    | `crashlytics`, `sentry`                     |
| `analytics` | `firebase-analytics`, `posthog`             |
| `auth`      | `supabase`                                  |
| `email`     | `supabase` (a server function calls Resend) |
| `purchases` | `revenuecat`                                |
| `updates`   | `hot-updater`                               |
| `push`      | `messaging` (Firebase Cloud Messaging)      |
| `reminders` | `expo-notifications`                        |

## Call a service

```ts
import { services } from '@/services';

services.analytics.track('challenge_done', { category: 'social' });
services.errors.capture(error, { screen: 'Home' });
const hasPremium = await services.purchases.hasAccess('premium');
```

- Add new event, entitlement and email names to the app's `src/services.types.ts`.
- Analytics and errors never throw. Handle rejections from `auth`, `purchases`, `push`, `email`, `reminders` and `updates`.
- Database queries are not here. Put them in the app's `src/data`, using the client from `src/data/client.ts`.
- Never put private content, such as a journal entry, in event properties or error context.

## Add services to an app

Use `apps/mobile-stretch` as the example.

1. **Install.** Add `@shared/services` and only the SDKs the app uses to its `dependencies`. Expo builds in every native SDK the app depends on, so never move SDKs out of `devDependencies` in this package.
2. **Copy the setup files:**
   - `app.config.ts`, `metro.config.js`, `tsconfig.json`, `.env.example`
   - `src/config.ts`, `src/services.ts`, `src/services.types.ts`, `src/services.web.ts`, `src/data/client.ts`
   - `src/navigation/screens/Services.tsx`
   - `supabase/migrations`
   - `src/__tests__/appConfig.test.ts`
3. **Update `app.json`** with the service plugins, the two `googleServicesFile` paths and the push entitlement. Call `services.start()` in `index.tsx`. Show the Services screen only outside production. If the app hides its headers, copy the screen from Legacy, which clears the status bar.
4. **Create the vendor projects.** Each app gets its own Firebase and Supabase projects. Save `google-services.json` and `GoogleService-Info.plist` in the app folder. Native builds fail without them.
5. **Fill in `.env.local`** from `.env.example`. These values ship inside the app, so use public keys only.
6. **Set up Supabase:**
   - Run the app's migrations with `supabase db push`.
   - Deploy both functions: `supabase functions deploy --workdir shared/services --project-ref <project>`.
   - Set the `RESEND_API_KEY`, `EMAIL_FROM` and `APP_NAME` function secrets.
   - Set Resend as the SMTP provider, and show `{{ .Token }}` in the sign-in email.
   - Turn on asymmetric JWT signing keys, or the functions reject every user.
7. **Set up Hot Updater.** Remove `expo-updates` first, then run `pnpm exec hot-updater init` in the app folder. Choose Expo, Supabase and the fingerprint strategy.
8. **Set up purchases.** Add the In-App Purchase capability in Xcode. On Android, RevenueCat recommends the `singleTop` launch mode, because the default can cancel a purchase while someone verifies a payment in another app.
9. **Check it on a phone** with a release build and the app's "Check services" button. It is hidden when `EXPO_PUBLIC_ENVIRONMENT` is `production`.

## Replace a vendor

1. Add an adapter in `src/providers` that matches the job's type in `src/types.ts`, with tests, and list it under `exports` in `package.json`.
2. Swap it in each app's `src/services.ts`.
3. Swap the SDK in each app's `package.json`, and its plugin in `app.json`.
4. Add the new SDK to the restricted imports in `tooling/eslint/src/eslint.base.mjs`.

A swap that changes native code needs a store release. An over-the-air update can't deliver it.
