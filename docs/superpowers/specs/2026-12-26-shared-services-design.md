# Shared services design

## Why

Legacy, MindLoop and Stretch need the same outside services. Set the pattern up once, give each app its own keys, and keep vendor names out of app code so a vendor can be replaced later.

## Goals

- One package, `@shared/services`, organized by job rather than by vendor.
- Each app has one setup file that picks vendors and passes that app's keys.
- An app's native build contains only the SDKs that app installs.
- A failing vendor never breaks the app or another vendor.

## Non-goals

- A generic database API. Supabase queries live in each app's `src/data` folder, behind functions such as `getChallenges()`.
- Sign-in, paywall or notification screens. This delivers the services those screens will call.
- Sending push notifications from a server. Test pushes come from the Firebase console.
- Web support for these services. Web builds get an empty setup.

## Who does what

| Job         | Vendors                      | App code calls                                                                                   |
| ----------- | ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `errors`    | Sentry, Firebase Crashlytics | `errors.capture(error, context)`                                                                 |
| `analytics` | PostHog, Firebase Analytics  | `analytics.track(event, properties)`, `analytics.screen(name)`                                   |
| `auth`      | Supabase                     | `auth.sendCode(email)`, `auth.verifyCode(email, code)`, `auth.signOut()`, `auth.deleteAccount()` |
| `purchases` | RevenueCat                   | `purchases.hasAccess(entitlement)`, `getPackages()`, `purchase()`, `restore()`                   |
| `updates`   | Hot Updater                  | `updates.check()`, `updates.apply()`                                                             |
| `push`      | Firebase Cloud Messaging     | `push.register()`                                                                                |
| `email`     | Resend, via Supabase         | `email.send(template)`                                                                           |
| `reminders` | expo-notifications           | `reminders.setDaily(reminder)`, `reminders.cancel(id)`                                           |

`errors` and `analytics` take a list of vendors and send to all of them. Every other job takes one.

## Approaches

1. **One package with a separate import per vendor (picked).** `@shared/services` holds the vendor-free API; `@shared/services/sentry` and the others hold adapters. One place to maintain, and unused SDKs stay out.
2. **One package per vendor.** The strictest separation, but nine or more packages of configuration for three apps.
3. **Each app calls the SDKs directly.** Least code today, but three copies of the setup and a vendor swap touches every screen.

## Decided by Ethan

- A shared package, with each app passing its own keys.
- A vendor-neutral API.
- Firebase covers push, analytics and crash reporting.
- Account deletion and daily reminders are included.

## Constraints found

- **Autolinking follows peer dependencies.** Expo links the native code of an app's dependencies and peer dependencies, recursively. SDKs must therefore be `devDependencies` of `@shared/services` and real `dependencies` of each app that uses them. Listing them as peers would put every SDK in every app.
- **Firebase needs dynamic frameworks on iOS** (`useFrameworks: "dynamic"`), and Xcode 26.2 or later. This is the most likely build problem, so it is proven in Stretch before the other services are added.
- **Hot Updater refuses to run while `expo-updates` is installed.**
- **The Resend key is a secret.** It lives only in Supabase function secrets.
- **Keys in the app are public.** Only publishable keys go in `EXPO_PUBLIC_` variables.

## Calls made here (change any of them)

- **Crashlytics owns native crashes; Sentry gets JavaScript errors.** Two native crash handlers can interfere, so Sentry runs with `enableNativeCrashHandling: false`. Handled and unhandled JavaScript errors go to both.
- **Sign-in is an emailed one-time code.** No passwords or deep links to build. Supabase sends it through Resend once Resend is set as its SMTP provider.
- **Left-out services:** `errors`, `analytics` and `updates` do nothing, and `hasAccess` returns `false`. Calls a person is waiting on (`sendCode`, `purchase`, `register`, `send`) throw `ServiceNotConfiguredError`, because silent success would mislead them.
- **Identity follows login.** A new user is identified in errors, analytics and purchases. Those reset only when a signed-in user signs out, never on a signed-out launch, which would give PostHog a new visitor every time.
- **Sign-out unregisters push first,** while the user is still allowed to delete their token.
- **Email:** the app sends only a template name. The server takes the recipient from the signed-in user.
- **One Supabase project for every app; one Firebase project per app.** See "One backend" below.
- **Updates** download on launch and apply on the next launch, unless marked required.

- **Deleting an account** removes the person's data in that app, and the Supabase user once no app uses it. It does not cancel a store subscription or erase vendor analytics; the app's screen must say so about the subscription.
- **Reminders belong to the phone,** so signing out leaves them on. An app can cancel them itself.

## Changed while building

- **RevenueCat stays on version 11.** Version 12 needs every native library on Swift Package Manager, and ours still use CocoaPods.
- **Server functions live once** in `shared/services/supabase`, with the migrations.
- **`start()` also checks for updates,** so each app doesn't repeat it.
- **Push follows login.** The phone's token is saved again at sign-in when notifications are already allowed.
- **Signing out affects this phone only.**
- **Signing out keeps a PostHog opt-out.** PostHog's reset would otherwise turn tracking back on.
- **`expo-notifications` asks for notification permission** for both push and reminders, because Firebase deprecated its own.

## One backend

Ethan chose one Supabase project for all apps, on free plans. What that means:

- **One login, with access per app.** The same email is the same user in every app. `app_access` records which apps they can use, and database rules check it. Signing in to an app grants access to it. Access can be revoked for one app without affecting the others.
- **Push tokens** record their app, because each app sends through its own Firebase project.
- **Emails** name the app that asked for them, such as `Stretch <stretch@emails.eneff.com>`. The sign-in code email is shared and names no app.
- **Updates** use one Hot Updater setup, with a separate channel for each app.
- **PostHog** also uses one project, because its free plan allows one. Events carry the app's bundle ID.

## Replacing a vendor

Write a new adapter for the job, change one line in each app's `src/services.ts`, and swap the SDK in the app's `package.json`. A swap with native code needs a store release; it cannot go out as an over-the-air update.
