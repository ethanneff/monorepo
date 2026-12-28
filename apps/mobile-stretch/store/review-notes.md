# Review notes

1. [Notes to paste](#notes-to-paste) for the people who review the app
2. [Apple's rules](#apples-rules), one by one
3. [Google's rules](#googles-rules), one by one
4. [Missing](#missing) before the first submission

Checked on December 28, 2026, against Apple's [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (last updated October 16, 2026) and Google's [Developer Program Policies](https://play.google/developer-content-policy/). **Met** means the code or the texts do it now. **Check** means a screen being built must do it. **Missing** means it still has to be done.

## Notes to paste

For App Review Information in App Store Connect, and App access in Play Console. Check every step on the build you send.

```text
Stretch gives an adult one small, new thing to do each day, and keeps what they did as a memory. No account is needed, and everything except sign-in and buying works offline.

FIRST VISIT (about 2 minutes)
1. Tap "Get started". Pick some interests, then a comfort level, then how fast last week went. "Continue" leads on.
2. Tap "Show me", then "Done it". You don't need to do the challenge. Pick an answer, and tap "Save this minute".
3. The app asks whether it may count usage. "Yes, count mine", "No thanks", and no answer all let you go on. Tap "Continue".
4. Pick a reminder time, or tap "Not now". Declining notifications is fine.
5. The Stretch+ offer opens. "Stay on the free plan" closes it.

STRETCH+ (auto-renewable subscription, monthly or yearly)
The yearly plan has a free trial for new subscribers. To see the offer again: You tab, scroll down to "Stretch+", "Your plan". Scroll down in the offer for "Restore purchases", "Terms", and "Privacy".
After subscribing, the same place on the You tab has "Manage subscription" and "Restore purchases". "Restore purchases" is also on the very first screen.

HOW TO REACH EACH PAID FEATURE after subscribing in the sandbox
Follow this order. Swaps show only before today's challenge is done, and extras and journeys only after. The one-minute challenge of the first visit doesn't count as today's.
1. Three swaps a day: Today tab, "Swap it for another".
2. Finish today's challenge: tap "Done it", then "Save this day", then "See you tomorrow". You don't need to do the challenge.
3. Extra challenges: Today tab, scroll down to "If you want more", "Extra challenges".
4. All journeys: the same place, "Journeys". Free: the first three days of one.
At any time:
- Search: Memories tab, "Search your memories".
- Insights: Memories tab, "Insights". It fills in as days are rated.
- Memories older than 30 days: Memories tab, further down the list. A new install has none, so please use the demo account.

DEMO ACCOUNT (has 60 days of memories)
"Sign in" on the very first screen, or later on the You tab under "Account and data". Email: {demo email}. Tap "Email me a code". We send a 6-digit code to that address. Read it at {mailbox address} with the password in the sign-in fields.

ACCOUNT DELETION
Sign in, then You tab, scroll down to "Account and data", "Delete account", "Delete my account", "Delete". It removes the account's data from our server and the phone, and asks our service providers to delete theirs. It does not cancel a subscription, and the app says so. Please try this with an email address of your own, because it would delete the demo account for good. Without an account, the same place has "Delete everything".

PERMISSIONS
Camera and photos: only when adding a photo to a memory. Photos never leave the phone unless the person shares them. Notifications: a daily reminder and a notice before a trial ends, both scheduled on the phone.

OTHER
- The challenges are written in advance and ship inside the app. Nothing is generated while it runs.
- Nobody can see what someone else writes. There is no feed, chat, or profile.
- The app is not for health or medical use, and says so in its terms.
- Small fixes to the app's JavaScript can arrive over the air. They never change what the app is for or add paid features.
```

## Apple's rules

| Rule                                          | Applies because               | How Stretch meets it                                                                                                                                                                      | State                                                          |
| --------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 1.1 Objectionable content                     | 500 challenges                | Written to rules against danger, crime, pressure, alcohol, drugs, and dieting. Two sets of checks                                                                                         | Met                                                            |
| 1.2 User-generated content                    | People write notes            | Private to each person, with no way to publish them in the app, so moderation doesn't apply                                                                                               | Met                                                            |
| 1.4.1 Medical apps                            | It talks about how time feels | No health measurements or claims. The terms and description say it is not a medical device                                                                                                | Met                                                            |
| 1.4.5 Challenges that risk harm               | Challenges are the product    | No dangerous ones. People can leave out physical activity, strangers, or going out. The terms say to skip anything unsafe                                                                 | Met                                                            |
| 1.5 Contact information                       | Every app                     | The terms and privacy policy have a "Write to" button. `eneff.com/stretch` has help and an email address                                                                                  | Met once the web page is online                                |
| 1.6 Data security                             | Accounts                      | Encrypted connections, rows locked to their owner, no secret key in the app                                                                                                               | Check, after the database change is live                       |
| 2.1(a) Complete                               | Every app                     | No placeholder screens or text                                                                                                                                                            | Check. The terms still have one blank                          |
| 2.1(a) Demo account                           | Sign-in                       | A code by email needs a mailbox the reviewer can open                                                                                                                                     | **Missing**                                                    |
| 2.1(b) Purchases work in review               | Stretch+                      | Products must be ready to review and sent with the first version                                                                                                                          | **Missing**                                                    |
| 2.3 Accurate listing                          | Every app                     | Every sentence in the listing is something the app does                                                                                                                                   | Met, check again on the final build                            |
| 2.3.2 Say what costs extra                    | Stretch+                      | The description has a Stretch+ part, and picture 5 says it                                                                                                                                | Met                                                            |
| 2.3.3 Real screenshots                        | Every app                     | Five for each store, all of them the app's own screens. See the [listing](./listing.md#the-pictures)                                                                                      | Met, make them again if a screen in them changes               |
| 2.3.6 Age rating                              | Every app                     | Answers in the [listing](./listing.md#age-rating), raised to 18+                                                                                                                          | Met                                                            |
| 2.3.7 Unique name, no prices                  | Every app                     | No price or other app in the texts                                                                                                                                                        | The name is the **risk**. See the [listing](./listing.md#name) |
| 2.3.8 Listing fit for everyone                | Rated 18+                     | Nothing adult in it                                                                                                                                                                       | Met                                                            |
| 2.4.1 iPad                                    | iPhone app                    | Runs on an iPad in iPhone size. Apple encourages more but doesn't demand it                                                                                                               | Check once on an iPad                                          |
| 2.5.1 Current system                          | Every app                     | Built with the current tools, public APIs only                                                                                                                                            | Met                                                            |
| 2.5.2 No code that changes features           | Over-the-air updates          | Only fixes may go over the air. New features go through review                                                                                                                            | Met, by our own rule                                           |
| 2.5.4 Background use                          | Reminders                     | Local notifications only                                                                                                                                                                  | Met                                                            |
| 2.5.14 Recording activity                     | Usage statistics              | No screen or touch recording. PostHog's replay is not turned on                                                                                                                           | Met                                                            |
| 2.5.19 Hidden features                        | Test menu                     | Absent from production builds. `pnpm check:bundle` proves it                                                                                                                              | Met                                                            |
| 3.1.1 In-app purchase                         | Stretch+                      | Only through the store, with restore                                                                                                                                                      | Met                                                            |
| 3.1.2(a) Ongoing value, all devices           | Stretch+                      | New extras every day. Restore works on another phone                                                                                                                                      | Met                                                            |
| 3.1.2(b) No double subscriptions              | Two plans                     | One group, same level                                                                                                                                                                     | Met once set up as written                                     |
| 3.1.2(c) Clear terms before buying            | Stretch+                      | Name, length, what it adds, full price as the largest price, trial length, what happens after, terms, and privacy                                                                         | Met                                                            |
| 3.2.2(x) No forced ratings                    | Every app                     | Nothing asks for a rating to unlock something                                                                                                                                             | Met                                                            |
| 4.1 Copycats, 4.3 Spam                        | Many habit apps               | Its own idea, texts, and look                                                                                                                                                             | Met, apart from the name                                       |
| 4.2 Enough to do                              | Every app                     | 500 challenges, journeys, memories, recap                                                                                                                                                 | Met                                                            |
| 4.5.4 Notifications                           | Reminders                     | Optional, and no promotions                                                                                                                                                               | Met                                                            |
| 4.8 Login services                            | Sign-in                       | Only our own email code, so no other login is needed                                                                                                                                      | Met                                                            |
| 5.1.1(i) Privacy policy                       | Every app                     | In the app. Says what is collected, who gets it, how long, and how to delete it                                                                                                           | Met in the app. On the web once the page is online             |
| 5.1.1(ii) Consent for usage data              | Usage statistics              | Off until someone says yes. The first challenge's reward asks, with two equal choices. Until then events stay in memory. Error reports stay on, without personal content, and You says so | Met                                                            |
| 5.1.1(iii), (iv) Least data                   | Camera, photos                | The phone's own picker. Everything works without them                                                                                                                                     | Met                                                            |
| 5.1.1(v) Use without login, delete in the app | Accounts                      | Optional sign-in, and deletion under You                                                                                                                                                  | Met                                                            |
| 5.1.2(i) Say who gets data                    | Six vendors                   | Named in the policy. No tracking, so no tracking prompt                                                                                                                                   | Met                                                            |
| 5.1.3 Health data                             | None is used                  |                                                                                                                                                                                           | Not used                                                       |
| 5.2.1 Others' rights                          | Fonts, texts                  | Syne and Figtree have open licenses. The texts and icon are our own                                                                                                                       | Met                                                            |
| 5.6 Honest selling                            | Stretch+                      | No countdown, fake discount, or guilt                                                                                                                                                     | Met                                                            |

Apple also requires [these details on the offer](https://developer.apple.com/app-store/subscriptions/): the plan's name and length, what it includes, the full renewal price shown most prominently, restore, and links to the terms and privacy policy. The listing needs the same two links. Rules not in the table, such as those for kids, games, VPNs, and crypto, don't apply.

**The terms** follow Apple's [minimum terms](https://www.apple.com/legal/internet-services/itunes/dev/minterms/), except for the address and phone number.

## Google's rules

| Rule                                                                                                                             | How Stretch meets it                                                                                                                      | State                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [Subscriptions](https://support.google.com/googleplay/android-developer/answer/9900533): clear offer                             | Cost, billing period, automatic renewal, how to cancel, and that the app works without a subscription are on the offer, with no extra tap | Met                                                                          |
| Subscriptions: yearly price not shown mostly as a monthly one                                                                    | The yearly price is the largest. Both prices and the button show without scrolling on an iPhone SE                                        | Met. Check on a small Android phone                                          |
| Subscriptions: free trials                                                                                                       | Says how long it lasts, when it becomes paid, the price, and how to cancel                                                                | Met. The place to cancel is Settings on an iPhone and Google Play on Android |
| Subscriptions: a close button, and no taps in the same spot that end in buying                                                   | "Stay on the free plan" and a close button                                                                                                | Met                                                                          |
| Subscriptions: honest product names                                                                                              | "Stretch+ Yearly" and "Stretch+ Monthly", not "Free trial"                                                                                | Met                                                                          |
| Subscriptions: a way to cancel in the account settings                                                                           | "Manage subscription" under You opens Google's page                                                                                       | Met                                                                          |
| Subscriptions: lasting value                                                                                                     | Extras every day, and journeys, memories, and insights throughout                                                                         | Met                                                                          |
| Subscriptions: price and terms in the same language                                                                              | The app is in English only. Prices come from the store in the local currency                                                              | Met where the listing is in English                                          |
| [Payments](https://support.google.com/googleplay/android-developer/answer/9858738)                                               | Google Play billing only                                                                                                                  | Met                                                                          |
| [Health](https://support.google.com/googleplay/android-developer/answer/16679511): declaration                                   | Every app must fill it in. Answer in the [listing](./listing.md#other-store-questions)                                                    | Ready to enter                                                               |
| Health: no misleading claims                                                                                                     | None. The description says it is not a medical device and to ask a professional                                                           | Met                                                                          |
| Health: organization account                                                                                                     | Needed for medical and research apps, which Stretch is not                                                                                | Met, if Google agrees with the declaration                                   |
| [User data](https://support.google.com/googleplay/android-developer/answer/10144311): privacy policy                             | In the app, with a contact, named "Privacy policy", and naming the developer                                                              | Met in the app. On the web once the page is online                           |
| User data: prominent disclosure and consent                                                                                      | The app asks about usage statistics on the first visit and sends none before a yes                                                        | Met                                                                          |
| User data: Data safety                                                                                                           | [Answers](./privacy-labels.md) match the policy                                                                                           | Ready to enter                                                               |
| User data: no selling, encrypted                                                                                                 | No selling. HTTPS only                                                                                                                    | Met                                                                          |
| User data: [account deletion](https://support.google.com/googleplay/android-developer/answer/13327111) in the app and on the web | In the app, and by email from `eneff.com/stretch/delete-account`, which says what is deleted, what is kept, and how long it takes         | Met once the web page is online                                              |
| [Photos](https://support.google.com/googleplay/android-developer/answer/14115180)                                                | The phone's own picker, without the broad photo permission                                                                                | Met                                                                          |
| Advertising ID                                                                                                                   | Permission removed and collection off                                                                                                     | Met                                                                          |
| [Updates outside Google Play](https://support.google.com/googleplay/android-developer/answer/9888379)                            | JavaScript only, which the policy allows, and never native code                                                                           | Met                                                                          |
| [Listing](https://support.google.com/googleplay/android-developer/answer/9898842)                                                | No rankings, prices, or calls to install, also not in the pictures                                                                        | Met                                                                          |
| [Target age](https://support.google.com/googleplay/android-developer/answer/9867159)                                             | 18 and over, minors restricted                                                                                                            | Ready to enter                                                               |
| [Target Android version](https://support.google.com/googleplay/android-developer/answer/11926878)                                | Android 16 (API 36) or later has been required since August 31, 2026                                                                      | Met                                                                          |
| [AI-generated content](https://support.google.com/googleplay/android-developer/answer/13985936)                                  | It covers apps that generate content while they run. Stretch's texts are fixed                                                            | Doesn't apply                                                                |
| [Closed test](https://support.google.com/googleplay/android-developer/answer/14151465)                                           | A personal account made after November 13, 2023 needs 12 testers for 14 days in a row before launch                                       | **Missing**                                                                  |

## Missing

**In the app**

1. **Fill in the address and phone number** in `legal/terms.md`, then run `node src/legal/generate.ts`. Until then the production build of eneff.com fails on purpose.
2. **Check everything marked "Check"** on the final build.
3. **Decide how Android handles a payment check in a bank's app.** RevenueCat recommends the `singleTop` launch mode. Expo builds `singleTask`, which can cancel the purchase.

**Only Ethan can do**

1. Choose the name, and have it checked for trademarks.
2. Approve the price, the terms, and the privacy policy, and have a lawyer look at both texts. Ask about: the law that applies and where disputes go, the limit on responsibility, legal reasons for using data in Europe, and California's privacy law.
3. Open the Apple and Google developer accounts. Apple shows an individual's own name as the seller. Sign the paid apps agreement, and add bank and tax details. In the EU, Apple and Google also publish a seller's address and phone number.
4. Put the four pages online by merging them: support, terms, privacy policy, and how to delete an account. Then open each address in the [listing](./listing.md#web-addresses) in a private window, without a "checking your browser" page in front, which would also stop the stores' own checks.
5. Set the [secrets for deletion](../../../shared/services/README.md#deleting-someone-at-the-vendors), and answer deletion requests that come by email within 30 days, as the page and the policy promise. The same guide says how.
6. Create the products as in the [listing](./listing.md#subscriptions), and connect them to RevenueCat.
7. Make a mailbox and a demo account with 60 days of memories.
8. Set the vendor settings and accept the agreements under ["True only if"](./privacy-labels.md#true-only-if).
9. Find 12 people for Google's closed test.

**If Europe can wait:** launching in the United States first removes the seller address rule and most of the lawyer's list.
