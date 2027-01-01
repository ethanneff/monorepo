# Privacy labels

What to answer in App Store Connect under App Privacy, and in Play Console under Data safety. It comes from the code on December 28, 2026, and from what each vendor says its software collects. Change this file, the [privacy policy](../legal/privacy.md), and `ios.privacyManifests` in `app.json` together.

## What leaves the phone

| Who gets it                                                                                                 | What                                                                                                                                                                                                              | When                                                                                             | In the code                                                                                                              |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Supabase                                                                                                    | Email address, sign-in session                                                                                                                                                                                    | Signing in                                                                                       | `supabaseAuth` in `src/services.ts`                                                                                      |
| Supabase                                                                                                    | Challenges with dates, notes, and ratings; choices, among them what to make easier (hearing, moving, seeing, standing), working with others, and being up early; answers about weeks; reminder time. Never photos | While signed in                                                                                  | `src/data/sync.ts`, `Profile` in `src/store/types.ts`                                                                    |
| Supabase                                                                                                    | App version and platform, to look for an update                                                                                                                                                                   | Every launch                                                                                     | `hotUpdater`                                                                                                             |
| Resend                                                                                                      | Email address and the sign-in code                                                                                                                                                                                | Signing in                                                                                       | Set up in Supabase                                                                                                       |
| [Google Analytics](https://support.google.com/analytics/answer/10285841)                                    | The events in `src/services.types.ts`, sessions, purchases, an ID for this copy of the app, account ID, device details, rough location from the IP address                                                        | After someone says yes to usage statistics                                                       | `firebaseAnalytics`, `firebase.json`                                                                                     |
| [PostHog](https://posthog.com/docs/libraries/react-native)                                                  | The same events, app opens, an ID for this copy, account ID, device details, rough location from the IP address                                                                                                   | After someone says yes to usage statistics                                                       | `posthog`                                                                                                                |
| [Firebase Crashlytics](https://firebase.google.com/docs/ios/app-store-data-collection)                      | A request for its settings, with an ID for this copy, the model, system, and language. Crashes and errors, with the same and never the account ID                                                                 | Every launch, at most once an hour. Reports: when something fails. Both even with statistics off | `crashlytics`. Firebase Sessions, which reports each opening, is off through the plugin `@shared/services` in `app.json` |
| [Sentry](https://docs.sentry.io/platforms/react-native/data-management/data-collected/)                     | Errors and the steps before them, device details, an ID for this copy. Never the account ID or IP address                                                                                                         | When something fails, even with statistics off                                                   | `sentry`                                                                                                                 |
| Resend                                                                                                      | A log of each sign-in email, with the address, for [30 days](https://resend.com/docs/knowledge-base/downloading-documents)                                                                                        | Signing in                                                                                       | Set up in Supabase                                                                                                       |
| [RevenueCat](https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy) | Purchase history, a random or account ID, the vendor ID on iPhone, country, device model, language, versions                                                                                                      | Every launch                                                                                     | `revenuecat`                                                                                                             |

Usage statistics start undecided and off. The app asks on the first challenge's reward. Until the answer, events wait in memory: a yes sends them, a no drops them.

The answer belongs to the person. It is forgotten when someone signs out or deletes everything, and the IDs for this copy change with it.

RevenueCat sends nothing to PostHog. [Don't connect the two](../docs/measuring.md#keep-revenuecat-and-posthog-apart).

**The age check** sends nothing to us. Where the law requires it, Apple or Google tells the app an age range. The phone keeps only the day it was passed. Google says that its part [collects nothing](https://developer.android.com/google/play/age-signals/overview), so neither store's form needs a line for it.

Oddquest uses no push. Reminders are made on the phone.

The app asks nobody whether the internet works. NetInfo's request to Google is off in `src/services.ts`.

Notes, photos, searches, and how days or weeks felt never go to analytics or error reports. One answer does go to analytics, after a yes: the reason someone picks for leaving Oddquest+.

## App Store Connect

Choose **Yes, we collect data from this app**, then these ten types. All but the two under Diagnostics are **linked to the person**, because the account ID goes with them after sign-in. None is used for **tracking**.

| Type                               | Purpose                      | Why                                                                                                                           |
| ---------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Contact Info: Email Address        | App Functionality            | Sign-in                                                                                                                       |
| User Content: Other User Content   | App Functionality            | Notes and saved progress, when signed in                                                                                      |
| Sensitive Info                     | App Functionality            | "Is any of this hard for you?" says what is hard for someone, and Apple counts a disability as sensitive. Only when signed in |
| Identifiers: User ID               | App Functionality, Analytics | The account ID                                                                                                                |
| Identifiers: Device ID             | App Functionality, Analytics | The IDs for this copy of the app. Never the advertising ID                                                                    |
| Purchases: Purchase History        | App Functionality, Analytics | RevenueCat, which requires both                                                                                               |
| Usage Data: Product Interaction    | Analytics                    | The events                                                                                                                    |
| Location: Coarse Location          | App Functionality, Analytics | The country, for RevenueCat. After a yes, worked out from the IP address by the analytics vendors                             |
| Diagnostics: Crash Data            | App Functionality            | Crashlytics and Sentry. **Not linked**                                                                                        |
| Diagnostics: Other Diagnostic Data | App Functionality            | Device details and steps in error reports. **Not linked**                                                                     |

Leave these out, because nothing sends them: photos, search history, contacts, health, precise location, payment details, advertising data. Apple and Google take the payment outside the app.

## Play Console

- **Does your app collect or share any of the required user data types?** Yes
- **Is all of it encrypted in transit?** Yes
- **Can people ask for their data to be deleted?** Yes, in the app, and at `https://eneff.com/oddquest/delete-account`
- **Account creation:** the app offers it, by email code

For every type: collected, **not shared**, and not processed only in passing. Google doesn't count companies that work on our behalf as sharing, which every vendor above does.

| Type                                       | Can people choose? | Purpose                                          |
| ------------------------------------------ | ------------------ | ------------------------------------------------ |
| Personal info: Email address               | Optional           | App functionality, Account management            |
| Personal info: User IDs                    | Optional           | App functionality, Analytics, Account management |
| Personal info: Other info                  | Optional           | App functionality                                |
| Location: Approximate location             | Required           | App functionality, Analytics                     |
| Financial info: Purchase history           | Required           | App functionality, Analytics                     |
| App activity: App interactions             | Optional           | Analytics                                        |
| App activity: Other user-generated content | Optional           | App functionality                                |
| App info and performance: Crash logs       | Required           | Analytics                                        |
| App info and performance: Diagnostics      | Required           | Analytics                                        |
| Device or other IDs                        | Required           | App functionality, Analytics                     |

"Other info" is what to make easier, from Choices. "Required" means it can't be turned off. Purchase history, the country, and IDs go to RevenueCat, and an ID to Crashlytics, even when statistics are off.

## True only if

These are settings outside the code. If one is different, the answers above are wrong.

- **Google Analytics:** Google signals off, data sharing with Google products off, and no Google Ads account linked. Otherwise this may count as tracking.
- **PostHog and Sentry:** no advertising or data-selling connections.
- **RevenueCat:** no connections to other companies.
- **How long:** Google Analytics keeps event data for 14 months or less (Admin > Data retention, with "Reset on new activity" off), PostHog for 1 year, which its free plan does, and Sentry for 90 days or less. PostHog can take 2 more months to clear, which makes the policy's 14.
- **Deletion and agreements:** steps 7 and 12 of the [launch checklist](./launch.md) are done.
