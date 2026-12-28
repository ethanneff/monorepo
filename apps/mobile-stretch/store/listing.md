# Store listing

What people read before they install. Limits are from [App Store Connect](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/) and [Play Console](https://support.google.com/googleplay/android-developer/answer/9859152), read on December 28, 2026. `src/__tests__/listing.test.ts` checks them.

## Name

"Stretch" is a working title, and probably not free. A search of the US App Store finds many apps with "stretch" in the name, almost all about flexibility exercises, including one called "Stretch: Stretching & Mobility". Three problems follow: Apple may refuse the name, people who search it want something else, and nobody has checked trademarks.

Three alternatives. No app in the US App Store search had any of these names on December 28, 2026. Google Play, other countries, and trademarks are not checked.

| Name         | Why                                                                        |
| ------------ | -------------------------------------------------------------------------- |
| Wide Day     | Says the idea, and matches the rings. The strongest of the three           |
| Small Firsts | Says what you do: something small, for the first time                      |
| Long Light   | The dusk look, and the feeling of a long evening. Says least about the app |

A new name changes the app's name, icon label, legal texts, emails, shared picture, and the name "Stretch+". The bundle ID can stay.

## Apple

### Name

```text
Stretch: Daily Challenges
```

### Subtitle

```text
One small new thing a day
```

### Promotional text

```text
When every day is the same, weeks blur together. Get one small new thing to do today, and a place to remember it.
```

### Keywords

```text
novelty,habit,journal,memory,mindful,adventure,creative,ideas,reflection,routine,bored,curious
```

### Category

Lifestyle. No second category: Health & Fitness would promise something Stretch doesn't do.

## Google Play

### App name

```text
Stretch: Daily Challenges
```

### Short description

```text
One small new thing to do each day, and a place to remember it.
```

### Category

Lifestyle.

## Description

The same for both stores. Apple advises against prices in the text, because they differ by country.

```text
Do weeks blur together? Stretch gives you one small challenge a day, so today has something new in it.

Draw your front door from memory. Let a coin make your next five small choices. Ask a stranger whether a hot dog is a sandwich. Doing one never takes more than 15 minutes, and you choose how bold they are.

How it works
- See today's challenge. Not for you? Swap it.
- Do it, and add a note or a photo if you like.
- Say whether the day felt longer.
- Look back on your week, and on everything you've done.

Made to fit you
- Pick what you like: social, creative, mindful, adventurous, or reflective.
- Go from gentle to bold.
- Leave out talking to strangers, physical activity, spending money, or going out.
- 500 challenges to draw from.
- Miss a day? Two rest days a week never break your streak.

Yours
- No account needed. It works offline.
- Your photos are never uploaded.
- No ads.
- Export what you wrote whenever you want.

Free
One challenge a day with one swap, your weekly recap, your last 30 days of memories, and the first three days of one journey.

Stretch+ (optional subscription)
- Three swaps a day, and up to three extra challenges
- Every 30-day journey, such as 30 Days of Courage
- All your memories, with search
- Insights by category and over time

Stretch+ is billed by the year or by the month, through your store account. The yearly plan starts with a free trial if you haven't had one. It renews by itself every year or month until you cancel in your store account. The price is shown before you subscribe. If Stretch+ ends, you keep everything you wrote.

Stretch is for adults. It is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. Ask a health professional for medical advice.

Terms of use: https://eneff.com/stretch/terms
Privacy policy: https://eneff.com/stretch/privacy
```

## Web addresses

The pages are in `apps/web-eneff-com`, and go online when they are merged. Open each one before sending the listing.

| Asked for as                                            | Address                                    |
| ------------------------------------------------------- | ------------------------------------------ |
| Support URL and marketing URL (Apple), website (Google) | `https://eneff.com/stretch`                |
| Privacy policy (both)                                   | `https://eneff.com/stretch/privacy`        |
| Terms of use (Apple, in the description)                | `https://eneff.com/stretch/terms`          |
| Delete account URL (Google, in the Data safety form)    | `https://eneff.com/stretch/delete-account` |

## The first five screenshots

The pictures come later, from the finished app with made-up content. Portrait, 1320 by 2868 for the iPhone and 1080 by 1920 for Android. Apple shows the first three in search, so those must make sense alone. The words above each picture are large, at most six, and say one thing.

| #   | Screen                                   | Words above it                | What it must show                                                      |
| --- | ---------------------------------------- | ----------------------------- | ---------------------------------------------------------------------- |
| 1   | Challenge, light                         | One new thing today           | A short, inviting challenge, its category, and how long it takes       |
| 2   | Memories, with about ten entries         | Weeks you can remember        | Real-looking days with notes and photos we have the rights to          |
| 3   | Weekly recap                             | See your week open up         | Active days, the best memory, and how the week compared with the start |
| 4   | Choices: comfort and things to leave out | As gentle or bold as you like | The comfort scale and at least one thing left out                      |
| 5   | Journeys, dark                           | 30 days of courage            | The three journeys, with "Needs Stretch+" in the picture's words       |

Rules for the pictures: real screens only, no other phone brands, no prices, no "best" or "new", and nothing paid without saying so.

Google Play also needs a [512-pixel icon](./play-icon.png) and a [1024 by 500 picture](./play-feature.png). Both are here.

## Subscriptions

One group, so nobody can pay twice. Prices are from the design and are set in the stores, never in the app.

|                                 | Yearly                                       | Monthly                                      |
| ------------------------------- | -------------------------------------------- | -------------------------------------------- |
| Apple product ID                | `stretch_plus_yearly`                        | `stretch_plus_monthly`                       |
| Google product ID and base plan | `stretch_plus`, `yearly`                     | `stretch_plus`, `monthly`                    |
| Display name                    | Stretch+ Yearly                              | Stretch+ Monthly                             |
| Description (Apple, 45 at most) | All journeys, extras, memories, and insights | All journeys, extras, memories, and insights |
| Price in the US                 | $39.99                                       | $9.99                                        |
| Trial                           | 14 days free, once per person                | None                                         |
| Level (Apple)                   | 1                                            | 1                                            |

- **Group display name:** Stretch+
- **Google benefits (four, 40 characters each):** "Three swaps and three extras a day", "Every 30-day journey", "All your memories, with search", "Insights by category and over time"
- **RevenueCat:** entitlement `premium`, one current offering with the packages `$rc_annual` and `$rc_monthly`.
- Turn on the billing grace period in both stores. The app keeps Stretch+ on during it.
- Leave Family Sharing off. It can't be turned off again, and it lowers what a family pays.

## Age rating

The terms require 18, so both stores must say so.

**Apple:** answer the questions as below. They give 9+ because of "Health or Wellness Topics". Then choose **Override to Higher Age Rating: 18+**, which Apple [requires](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/) when an app's own terms set a higher age.

| Question                                                         | Answer | Why                                                                                   |
| ---------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------- |
| Parental controls, age assurance                                 | No     | The app has neither                                                                   |
| Unrestricted web access                                          | No     | It has no browser                                                                     |
| User-generated content, social media, messaging, shared location | No     | Nobody sees what someone else wrote. Sharing goes through the phone's own share sheet |
| Advertising                                                      | No     |                                                                                       |
| Profanity, horror, alcohol, tobacco, or drugs                    | None   | The library's checks look for these                                                   |
| Dating and relationships                                         | No     | Some challenges ask people to talk to others, never to date                           |
| Medical or treatment information                                 | None   |                                                                                       |
| Health or wellness topics                                        | Yes    | Some challenges are self-care in a broad sense, so the careful answer is yes          |
| Sexual content, violence, weapons                                | None   |                                                                                       |
| Gambling, contests, loot boxes                                   | None   | Points and levels are private and can't be bought                                     |

**Google:** answer the content rating questions the same way: no violence, sex, drugs, gambling, or shared content, and "yes" to digital purchases. Under Target audience, choose **18 and over** only, and turn on **Restrict Minor Access**.

## Other store questions

- **Encryption (Apple):** only standard encryption, so none to declare. `app.json` already says so.
- **Health apps (Google):** "My app doesn't provide any health features". Every app must answer. Challenges ask people to notice and try things. None guide stress, sleep, or meditation, and the app reads no health data. "Mindful" is one of five kinds of challenge, and Google lists mindfulness apps under stress management, so this is a judgment for Ethan. The description carries Google's medical wording either way.
- **Ads (Google):** no ads. **Advertising ID:** not used. The app blocks the permission.
- **Data safety and privacy labels:** see [privacy-labels.md](./privacy-labels.md).
- **Copyright:** 2026 Ethan Neff.
