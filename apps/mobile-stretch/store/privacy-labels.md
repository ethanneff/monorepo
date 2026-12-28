# Privacy labels

What to answer in App Store Connect under App Privacy, and in Play Console under Data safety. It comes from the code on December 28, 2026, and from what each vendor says its software collects. Change this file, the [privacy policy](../legal/privacy.md), and `ios.privacyManifests` in `app.json` together.

## What leaves the phone

| Who gets it                                                                                                 | What                                                                                                                                                       | When                                           | In the code                                           |
| ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| Supabase                                                                                                    | Email address, sign-in session                                                                                                                             | Signing in                                     | `supabaseAuth` in `src/services.ts`                   |
| Supabase                                                                                                    | Challenges with dates, notes, and ratings; choices; answers about weeks; reminder time. Never photos                                                       | While signed in                                | `src/data/sync.ts`, `Profile` in `src/store/types.ts` |
| Supabase                                                                                                    | A code for sending notifications to this phone                                                                                                             | Signed in, with notifications allowed          | `supabasePushTokens`                                  |
| Supabase                                                                                                    | App version and platform, to look for an update                                                                                                            | Every launch                                   | `hotUpdater`                                          |
| Resend                                                                                                      | Email address and the sign-in code                                                                                                                         | Signing in                                     | Set up in Supabase                                    |
| [Google Analytics](https://support.google.com/analytics/answer/10285841)                                    | The events in `src/services.types.ts`, sessions, purchases, an ID for this copy of the app, account ID, device details, rough location from the IP address | After someone says yes to usage statistics     | `firebaseAnalytics`, `firebase.json`                  |
| [PostHog](https://posthog.com/docs/libraries/react-native)                                                  | The same events, app opens, an ID for this copy, account ID, device details, rough location from the IP address                                            | After someone says yes to usage statistics     | `posthog`                                             |
| [Firebase Crashlytics](https://firebase.google.com/docs/ios/app-store-data-collection)                      | Crashes and errors, device details, an ID for this copy, account ID                                                                                        | When something fails, even with statistics off | `crashlytics`                                         |
| [Sentry](https://docs.sentry.io/platforms/react-native/data-management/data-collected/)                     | Errors and the steps before them, device details, IP address, account ID                                                                                   | When something fails, even with statistics off | `sentry`                                              |
| [Firebase Cloud Messaging](https://firebase.google.com/docs/ios/app-store-data-collection)                  | A code for sending notifications, an ID for this copy, device model, language, time zone, versions                                                         | Every launch                                   | `messaging`                                           |
| [RevenueCat](https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy) | Purchase history, a random or account ID, country, and the PostHog ID while statistics are on                                                              | Every launch                                   | `revenuecat`                                          |

Usage statistics start undecided and off. The app asks on the first challenge's reward. Until the answer, events wait in memory: a yes sends them, a no drops them.

RevenueCat also sends every subscription event to PostHog, for everyone who subscribes, also with statistics off: trials, payments, renewals, cancellations, and refunds, with the plan, the amount, and a random or account ID. This starts once [the two are connected](../docs/measuring.md#connect-revenuecat-to-posthog).

Notes, photos, searches, and how days or weeks felt never go to analytics or error reports. One answer does go to analytics, after a yes: the reason someone picks for leaving Stretch+.

## App Store Connect

Choose **Yes, we collect data from this app**, then these nine types. Every one is **linked to the person**, because the account ID goes with it after sign-in. None is used for **tracking**.

| Type                               | Purpose                      | Why                                                                              |
| ---------------------------------- | ---------------------------- | -------------------------------------------------------------------------------- |
| Contact Info: Email Address        | App Functionality            | Sign-in                                                                          |
| User Content: Other User Content   | App Functionality            | Notes and saved progress, when signed in                                         |
| Identifiers: User ID               | App Functionality, Analytics | The account ID                                                                   |
| Identifiers: Device ID             | App Functionality, Analytics | The IDs for this copy of the app and for notifications. Never the advertising ID |
| Purchases: Purchase History        | App Functionality, Analytics | RevenueCat, which requires both                                                  |
| Usage Data: Product Interaction    | Analytics                    | The events                                                                       |
| Location: Coarse Location          | Analytics                    | Worked out from the IP address by the analytics vendors and RevenueCat           |
| Diagnostics: Crash Data            | App Functionality            | Crashlytics and Sentry                                                           |
| Diagnostics: Other Diagnostic Data | App Functionality            | Device details and steps in error reports                                        |

Leave these out, because nothing sends them: photos, search history, contacts, health, precise location, payment details, advertising data. Apple and Google take the payment outside the app.

## Play Console

- **Does your app collect or share any of the required user data types?** Yes
- **Is all of it encrypted in transit?** Yes
- **Can people ask for their data to be deleted?** Yes, in the app, and at the web page still to be made
- **Account creation:** the app offers it, by email code

For every type: collected, **not shared**, and not processed only in passing. Google doesn't count companies that work on our behalf as sharing, which every vendor above does.

| Type                                       | Can people choose? | Purpose                                          |
| ------------------------------------------ | ------------------ | ------------------------------------------------ |
| Personal info: Email address               | Optional           | App functionality, Account management            |
| Personal info: User IDs                    | Optional           | App functionality, Analytics, Account management |
| Location: Approximate location             | Required           | Analytics                                        |
| Financial info: Purchase history           | Required           | App functionality, Analytics                     |
| App activity: App interactions             | Optional           | Analytics                                        |
| App activity: Other user-generated content | Optional           | App functionality                                |
| App info and performance: Crash logs       | Required           | Analytics                                        |
| App info and performance: Diagnostics      | Required           | Analytics                                        |
| Device or other IDs                        | Required           | App functionality, Analytics                     |

"Required" means it can't be turned off. Purchase history, location, and IDs go to RevenueCat and Firebase even when statistics are off, and purchase history from there to PostHog.

## True only if

These are settings outside the code. If one is different, the answers above are wrong.

- **Google Analytics:** Google signals off, data sharing with Google products off, and no Google Ads account linked. Otherwise this may count as tracking.
- **PostHog and Sentry:** no advertising or data-selling connections.
- **RevenueCat:** its only connection is PostHog.
- **Agreements:** a data processing agreement accepted with Supabase, Google, PostHog, Sentry, RevenueCat, and Resend. The privacy policy says each protects data as well as we do.
