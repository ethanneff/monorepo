# Launch checklist

What only Ethan can do before and after Oddquest goes to the stores, in order. Each step says where, and what to paste. Rules and laws were read on December 28, 2026.

**Start steps 1 to 5 now.** They wait for other people, and nothing else has to be ready.

| Step                              | Why it takes long                                                            |
| --------------------------------- | ---------------------------------------------------------------------------- |
| 2. The lawyer                     | Reads two texts and answers the questions below                              |
| 3. The company                    | The state has to register it, and then its D-U-N-S number takes up to a week |
| 3. Apple's Small Business Program | The lower fee starts 15 days after the end of Apple's month that you join in |
| 5. Google's closed test           | 12 people for 14 days in a row, after a build is up                          |

## Decide

**1. The name and the price**

- [x] The name is Oddquest, picked for [how people search](./listing.md#name).
- [ ] Have a trademark search done for it. A new name would have to come before all later steps.
- [ ] Register `oddquest.app`, so nobody else takes it. It was free on December 29, 2026. `oddquest.com` is not.
- [x] The price is $39.99 a year and $9.99 a month, from [the research](../../../tooling/stretch-loop/BENCHMARKS.md#what-the-closest-apps-charge). They are set in step 9 only. The app and the pictures name no price, apart from the two review screenshots.

**2. The lawyer**

- [ ] Fill in the blanks: the company's name in `legal/terms.md` and `legal/privacy.md`, and its postal address and phone number in the last line of `legal/terms.md`, which Apple asks for. Run `node src/legal/generate.ts` in `apps/mobile-stretch`, and commit all four files. A store build stops until then, and eneff.com leaves out all Oddquest pages.
- [ ] Send `legal/terms.md` and `legal/privacy.md`, and ask:
  - Which law applies, and where are disputes settled? Does the limit on responsibility hold?
  - Is the way we handle [state age laws](./review-notes.md#state-age-laws) enough? Above all: someone who refuses to share an age range can use Oddquest, as before. In California, is asking a duty for an app like this one from January 1, 2027?
  - "Is any of this hard for you?" stores whether seeing, hearing, moving, or standing is hard for someone, if they sign in. Does a health data law, such as Washington's, ask for more than the privacy policy says?
  - Does California's privacy law apply to an app this small?

## Accounts

**3. Apple**

- [x] A company makes Oddquest, so no person's name is in the app or shown as the seller.
- [ ] Register it, such as an LLC. A trade name (DBA) is not enough, and Apple counts a sole proprietor as an individual. Its name, address, and phone number are public on Google Play, so don't use your home address or your own number.
- [ ] Get its free [D-U-N-S number](https://developer.apple.com/help/account/membership/D-U-N-S/), which both stores ask for. It takes up to 5 business days, and up to 2 more until Apple knows it.
- [x] The app's ID is `com.eneff.oddquest`, since December 30, 2026. It can never change once a store has it.
- [x] Firebase knows that ID since December 30, 2026, for Apple and Android, with the push key. The two apps with the old ID are removed, and can be restored there for 30 days.
- [ ] Before a store build, put the `GoogleService-Info.plist` and `google-services.json` for `com.eneff.oddquest` in `apps/mobile-stretch`, from the [Firebase console](https://console.firebase.google.com) > `eneff-stretch` > Project settings > General. Older copies have the old ID.
- [ ] Check that `mail@eneff.com` takes mail: send it a message from another account. The app, the legal texts, and the web pages show it. If it bounces, add it in [Google Admin](https://admin.google.com) > Directory > Users > you > Alternate email addresses.
- [ ] Turn your own [Developer Program](https://developer.apple.com/support/account/) membership into the company's: "Updating an individual membership to an organization membership" has the request. Apple asks for the D-U-N-S number, a website, and a work email address at its domain, and maybe for business documents. Do this before the app is in the store, or it shows your name until then.
- [ ] [App Store Connect](https://appstoreconnect.apple.com) > Business: accept the **Paid Apps** agreement, and add the bank account and tax forms.
- [ ] [Join the Small Business Program](https://developer.apple.com/app-store/small-business-program/enroll/). **Apple keeps 15% instead of 30% only after this.** List any other developer account you own or control.

**4. Google**

- [ ] Open a [Play Console](https://play.google.com/console/signup) account for an organization, and set up a payments profile. Subscriptions cost 15% from the first dollar, with nothing to join.

**5. Google's closed test.** Only for a personal account made after November 13, 2023, so skip it with the company's account.

- [ ] Find 12 people with Android phones. In Play Console > Test and release > Testing > Closed testing, add their Google addresses, once step 13 has made a build.
- [ ] After 14 days in a row with all 12, choose **Apply for production** on the Dashboard.

## Server

The project is `ptmlwnvdwsdwnxlxjhil`, which Legacy and MindLoop use too. Run the commands from the root of the repo. They ask you to sign in, and for the database password, which is under Project settings > Database.

**6. Database and functions**

- [x] The database has every migration, the last one (`20261230000000_app_versions.sql`) since December 30, 2026. To add one later, see [Migrations](../../../shared/services/README.md#the-shared-backend).
- [x] The functions `delete-account`, `send-email`, and `demo-sign-in` are online since December 30, 2026. Put them online again after each change to them:

  ```sh
  npx supabase@latest login
  npx supabase@latest functions deploy --workdir shared/services --project-ref ptmlwnvdwsdwnxlxjhil
  ```

**7. Server secrets.** They delete people at the vendors, and let app reviewers sign in.

- [ ] Get each value, and put them in a file outside the repo, such as `~/stretch-secrets.env`:

  ```sh
  # Where to write when a vendor did not confirm a deletion.
  DELETION_EMAIL=
  # https://us.posthog.com/settings/user-api-keys: New key, for the shared project only, scope person:write only.
  POSTHOG_DELETION_KEY=
  # PostHog > Settings > Project: the number.
  POSTHOG_PROJECT_ID=
  # RevenueCat > the Oddquest project > API keys: a new secret key, V1.
  STRETCH_REVENUECAT_SECRET=
  # Google Cloud > Oddquest's Firebase project. Turn on "Google Analytics Admin API". Then IAM > Service accounts > Create,
  # Keys > Add key > JSON. Paste the whole file as one line between single quotes. In Google Analytics > Admin >
  # Property access management, add the account's email as Editor.
  GOOGLE_DELETION_ACCOUNT=
  # Google Analytics > Admin > Property details: the number.
  STRETCH_ANALYTICS_PROPERTY=
  # An address that never signed in to one of our apps, and that takes mail. mail+review@eneff.com works.
  STRETCH_DEMO_EMAIL=
  # Six digits you make up. Not 123456.
  STRETCH_DEMO_CODE=
  ```

- [ ] Send them, then check that the [list](https://supabase.com/dashboard/project/ptmlwnvdwsdwnxlxjhil/functions/secrets) has all eight, and `RESEND_API_KEY` and `EMAIL_DOMAIN` too:

  ```sh
  npx supabase@latest secrets set --project-ref ptmlwnvdwsdwnxlxjhil --env-file ~/stretch-secrets.env
  ```

**8. The sign-in email.** All in the [Supabase dashboard](https://supabase.com/dashboard/project/ptmlwnvdwsdwnxlxjhil).

- [ ] Authentication > Emails > SMTP settings: Resend is set. Without it, a free project may not be able to change the texts below.
- [ ] Authentication > Emails > Templates: paste this into both **Confirm sign up**, which new people get, and **Magic link**, which everyone else gets. It names no app, because all apps send it.

  Subject:

  ```text
  Your sign-in code: {{ .Token }}
  ```

  Body:

  ```html
  <p>Type this code in the app to sign in:</p>
  <p style="font-size: 32px; letter-spacing: 6px">
    <strong>{{ .Token }}</strong>
  </p>
  <p>
    It works for one hour. If you didn't ask for it, you can ignore this email.
  </p>
  ```

- [ ] Authentication > Sign In / Providers > Email: the code has **6** digits and lasts **3600** seconds.
- [ ] Project settings > JWT keys: the current key is asymmetric (ES256 or RS256). Otherwise no function works.

## Products

The values are in the listing, under [Subscriptions](./listing.md#subscriptions).

**9. In the stores**

- [x] App Store Connect has the app since December 31, 2026, with the Apple ID `6854930817`. TestFlight has an internal group, "Oddquest team".
- [ ] App Store Connect > Oddquest > Monetization > Subscriptions: one group with both plans, each with its price, its review screenshot, and its review notes. Add the 14-day trial to the yearly one as an introductory offer.
- [ ] The same page: turn on **Billing Grace Period**.
- [ ] Play Console > Create app, then Monetize with Play > Products > Subscriptions: one subscription, two base plans. Add the trial as an offer on the yearly one, for new customers. Set the age rating of the subscription.

**10. RevenueCat**

- [ ] [RevenueCat](https://app.revenuecat.com) > the Oddquest project > Apps: add the App Store app and the Play Store app. Each page asks for that store's key and links to a guide for it. Turn on the server notifications it offers for both.
- [ ] Product catalog: import the products. Make the entitlement `premium`, and attach all of them. Make one offering, set it as default, with the packages `$rc_annual` and `$rc_monthly`.
- [ ] Integrations: leave **PostHog** and all others off. The privacy policy promises it.

## Web pages

**11. Put eneff.com/oddquest online**

- [ ] Merge the pull request once step 2 is done. Vercel's build log must not say "this build leaves out eneff.com/oddquest".
- [ ] Let the stores read the four pages. [Vercel](https://vercel.com/dashboard) > the eneff.com project > Firewall > **⋯** > Configure > Add New > Rule:

  | Field | Value                                  |
  | ----- | -------------------------------------- |
  | Name  | Oddquest pages for the app stores      |
  | If    | Request Path, Starts with, `/oddquest` |
  | Then  | Bypass                                 |

  Save Rule, Review Changes, Publish. The bot check stays on for the rest of the site.

- [ ] Check it. Each line must say 200:

  ```sh
  for page in "" /privacy /terms /delete-account; do curl -s -o /dev/null -w "%{http_code} $page\n" "https://eneff.com/oddquest$page"; done
  ```

## Vendors

**12. Settings and agreements**

- [ ] Set what ["True only if"](./privacy-labels.md#true-only-if) lists, or the privacy answers are wrong.
- [ ] Accept a data processing agreement with Supabase, Resend, Google, PostHog, Sentry, and RevenueCat.

## The build

**13. Make it**

- [ ] Fill in `apps/mobile-stretch/.env.local`, with `EXPO_PUBLIC_ENVIRONMENT=production` and RevenueCat's two public keys from its API keys page.
- [ ] Make `apps/mobile-stretch/.env.sentry-build-plugin` with `SENTRY_ORG`, `SENTRY_PROJECT`, and `SENTRY_AUTH_TOKEN`, copied from [Sentry](https://sentry.io). [For the stores](../README.MD#for-the-stores) says where each one is. The token is a secret and stays out of Git. The build stops at once without them.
- [ ] Follow [For the stores](../README.MD#for-the-stores).
- [ ] In Xcode > Signing & Capabilities, pick your team. **Declared Age Range** must be in the list. Add **In-App Purchase**.
- [ ] Upload to TestFlight, and to the closed test of step 5. The builds in TestFlight so far are `staging` ones with pretend purchases, and Apple doesn't let those into the store.

**14. Try it on real phones,** which no simulator can stand in for

- [ ] Buy, cancel, and restore, with a sandbox account on iPhone and a [license tester](https://support.google.com/googleplay/android-developer/answer/6062777) on Android. On Android, switch to another app while Google's sheet is open, come back, and finish.
- [ ] Sign in with a new address, and with one that signed in before. Both get a code.
- [ ] iPhone: Settings > Developer > Sandbox Apple Account > Manage > Age Assurance, pick **16 to 17**. Oddquest must say "Oddquest is for adults". Pick **18+**, tap **Check again**, and it opens.
- [ ] Delete an account that said yes to statistics. No email about it may arrive at `DELETION_EMAIL`.
- [ ] Open it once on an iPad.

## The store pages

**15. Fill in the forms.** All answers are written down.

- [ ] Texts, category, web addresses, age rating, and other questions: [listing](./listing.md).
- [ ] Pictures: `store/pictures`, in the order of [the table](./listing.md#the-pictures).
- [ ] App Privacy at Apple, Data safety at Google: [privacy labels](./privacy-labels.md).
- [ ] Availability: **United States only,** at both. That keeps your address and phone number off the store page, which the EU asks for, and takes European law off the lawyer's list.

**16. The demo account.** Do this right before each time you send the app for review, so its last day is yesterday.

- [ ] Get the secret key at [API keys](https://supabase.com/dashboard/project/ptmlwnvdwsdwnxlxjhil/settings/api-keys). Then, in `apps/mobile-stretch`:

  ```sh
  read -rs "SUPABASE_SECRET_KEY?Secret key: " && export SUPABASE_SECRET_KEY
  node --no-warnings --env-file=.env.local --env-file="$HOME/stretch-secrets.env" scripts/demo-account.ts
  ```

  It makes the account, or empties it and fills it again: 60 made-up memories, and Oddquest+ for a year.

- [ ] Sign in with it on a phone, with the address and code of step 7. If it says to wait, wait a minute.
- [ ] Paste the [notes for reviewers](./review-notes.md#notes-to-paste), with the address and code filled in. At Apple: App Review Information, with **Sign-in required** on. At Google: Monitor and improve > Policy and programs > App content > Sign-in details > Add new instructions. Say under "Any other instructions" that the code never changes.

**17. Send it**

- [ ] Apple: add both subscriptions to the version before **Add for Review**. The first ones must go with a version.
- [ ] Choose to release by hand at both stores, so they start on the same day.

## After launch

**18. On the day**

- [ ] In `apps/web-eneff-com/src/utils/oddquest.ts`, fill in `stores` and merge. eneff.com/oddquest then says "Get it" instead of "Coming to". Every shared week leads there.

  ```ts
  const stores: { apple?: string; google?: string } = {
    apple:
      'https://apps.apple.com/us/app/id<the number in App Store Connect, App Information>',
    google: 'https://play.google.com/store/apps/details?id=com.eneff.oddquest',
  };
  ```

- [ ] Move `~/stretch-secrets.env` into your password manager. The next review needs it again.

**19. From then on**

- [ ] Once both stores show Oddquest, add its two rows to `app_versions`, as in [Ask people to update](../../../shared/services/README.md#ask-people-to-update). Until then nobody can be asked.
- [ ] Answer [deletion requests by email](../../../shared/services/README.md#deleting-someone-at-the-vendors) within 30 days. The page and the policy promise it.
- [ ] Leave the demo account on while Oddquest is in the stores, because Google can review at any time. If its code gets around, change `STRETCH_DEMO_CODE` as in step 7, and in both stores' forms.
- [ ] Before a change to what Oddquest collects, sells, or does: tell Apple and Google first. [Texas asks for it](./review-notes.md#state-age-laws).
- [ ] Look at the age laws again before **May 6, 2027** (Utah) and **July 1, 2027** (Louisiana, and California for older installs).
