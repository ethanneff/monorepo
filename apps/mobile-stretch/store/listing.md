# Store listing

What people read before they install. Limits are from [App Store Connect](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/) and [Play Console](https://support.google.com/googleplay/android-developer/answer/9859152), read on December 28, 2026. `src/__tests__/listing.test.ts` checks them.

## Name

**Oddquest: Daily Side Quests.** The app was called Stretch until December 29, 2026. Many apps have that name, and people who search it want flexibility exercises.

- **Why "side quests":** it is what people search for, and it says what the app does. In [Google Trends](https://trends.google.com/trends/explore?date=today%205-y&geo=US&q=side%20quest,daily%20challenge,30%20day%20challenge) for the US, "side quest" gets about four times as many searches as "daily challenge", and is growing, while "30 day challenge" shrinks. Many of those are about video games. The App Store and Google Search suggest it as you type.
- **Why it can work:** the other side quest apps are small. In the US App Store, most have fewer than 20 ratings, and the largest two have about 240.
- **Why "Oddquest" in front:** "Side Quest" by itself is used by many apps and is a registered trademark for software, so it can only describe the app. On December 29, 2026, no app in the App Store (US, UK, Canada, Australia) or in Google Play (US) was called Oddquest, and a web search found no company or trademark with that name. That is not a legal check.
- **Why "try something new" in the subtitle:** searches for it in the US are about three times what they were three years ago.

In the code, the app is still `stretch`: the folder, the database, and the product IDs. Nobody sees those. The app's ID, which the address of the Google Play page shows, is `com.eneff.oddquest`.

## Apple

### Name

```text
Oddquest: Daily Side Quests
```

### Subtitle

```text
Try something new every day
```

### Promotional text

```text
When every day is the same, weeks blur together. Get one small side quest to do today, and a place to remember it.
```

### Keywords

```text
challenge,habit,bored,things,comfort,zone,adventure,random,fun,ideas,journal,self,improvement,goal
```

### Category

Lifestyle. No second category: Health & Fitness would promise something Oddquest doesn't do.

## Google Play

### App name

```text
Oddquest: Daily Side Quests
```

### Short description

```text
Try something new every day: one small side quest, and a place to remember it.
```

### Category

Lifestyle.

## Description

The same for both stores. Apple advises against prices in the text, because they differ by country.

```text
Do weeks blur together? Oddquest gives you one small side quest a day: a challenge to try something new.

Draw your front door from memory. Let a coin make your next five small choices. Give the plainest thing on your desk a museum title. Doing one takes 15 minutes at most, and you choose how bold they are. A few send you somewhere first. You can leave those out.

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

Oddquest+ (optional subscription)
- Three swaps a day, and up to three extra challenges
- Every 30-day journey, such as 30 Days of Courage
- All your memories, with search
- Insights by category and over time

Oddquest+ is billed by the year or by the month, through your store account. The yearly plan starts with a free trial if you haven't had one. It renews by itself every year or month until you cancel in your store account. The price is shown before you subscribe. If Oddquest+ ends, you keep everything you wrote.

Oddquest is for adults. It is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. Ask a health professional for medical advice.

Terms of use: https://eneff.com/oddquest/terms
Privacy policy: https://eneff.com/oddquest/privacy
```

## Web addresses

The pages are in `apps/web-eneff-com`.

| Asked for as                                            | Address                                     |
| ------------------------------------------------------- | ------------------------------------------- |
| Support URL and marketing URL (Apple), website (Google) | `https://eneff.com/oddquest`                |
| Privacy policy (both)                                   | `https://eneff.com/oddquest/privacy`        |
| Terms of use (Apple, in the description)                | `https://eneff.com/oddquest/terms`          |
| Delete account URL (Google, in the Data safety form)    | `https://eneff.com/oddquest/delete-account` |

## The pictures

Five for each store, in this order, and Google's wide picture. The first two say what Oddquest does, and why someone would want it. All of them are screens of the app itself, with made-up content.

| #   | Words above it                                                                      | What it shows                                          | Description for people who can't see it (Google, 140 at most)                                          |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 1   | One small side quest a day                                                          | A challenge, its kind, and how long it takes           | Today's challenge: draw your front door from memory, then circle what you got wrong. 6 minutes         |
| 2   | So your weeks stop blurring                                                         | The memory of that day, with a photo and a note        | A saved memory: a drawing of a front door, the forgotten mail slot circled in red, and a note          |
| 3   | See which days felt long                                                            | The weekly recap                                       | A week as seven bars. The taller the day, the longer it felt                                           |
| 4   | Gentle or bold, you choose                                                          | The comfort scale, and things to leave out             | Three levels: gentle, curious, and bold. Below them, things to leave out, such as talking to strangers |
| 5   | 30 days of courage. The full journeys need Oddquest+, a paid subscription           | The three journeys, in dark                            | Three journeys: 30 Days of Courage, Noticing, and Play                                                 |
|     | Google's wide picture: One small side quest a day. Draw your front door from memory | Days that look alike, and the one with something in it | Seven days side by side. One is wide, and holds a drawing of a front door                              |

| Where                                      | Files                                                    | Size         |
| ------------------------------------------ | -------------------------------------------------------- | ------------ |
| Apple, iPhone with Dynamic Island (large)  | [pictures/apple-1320x2868](./pictures/apple-1320x2868)   | 1320 by 2868 |
| Apple, iPhone with Dynamic Island (medium) | [pictures/apple-1206x2622](./pictures/apple-1206x2622)   | 1206 by 2622 |
| Google, phone                              | [pictures/google-1080x1920](./pictures/google-1080x1920) | 1080 by 1920 |
| Google, feature graphic                    | [play-feature.png](./play-feature.png)                   | 1024 by 500  |
| Google, app icon                           | [play-icon.png](./play-icon.png)                         | 512 by 512   |

[Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) requires at least one for the medium iPhone, and makes smaller sizes from the large one. From April 2027 it also requires pictures for the iPhone Duo when the app is built with the iOS 27.1 tools or later. [Google](https://support.google.com/googleplay/android-developer/answer/9866151) requires two, and wants four to show an app in its collections. The app is for phones only, so neither store needs tablet pictures.

**Rules for the pictures:** real screens only, no prices, awards, numbers of users, or calls to install, and nothing paid without saying so. The words take at most a fifth of the picture, as Google asks. The status bar is drawn over the phone's own, with a full battery and signal.

### Make the pictures again

After a change to a screen in the table. You need a Mac with Chrome, Node 24, an iPhone 18 Pro simulator, and an Android emulator 1644 pixels wide (Sony_Xperia).

1. Install a release build with test links on both phones (`EXPO_PUBLIC_ENVIRONMENT=staging`, see the [README](../README.MD#build-a-release)). Open `stretch://test` once and allow it.
2. Put `pictures/source/door.jpg` in each phone's photos, as the newest one: `xcrun simctl addmedia <device> <file>`, or `adb push <file> /sdcard/Pictures/`, then `adb shell content call --uri content://media --method scan_volume --arg external_primary`.
3. In `apps/mobile-stretch`, take the screens. The device command is [agent-device](https://www.npmjs.com/package/agent-device) with its options for that phone. Add names, such as `week journeys`, to take only those.

   ```sh
   node store/pictures/shoot.ts apple "<device command>"
   node store/pictures/shoot.ts google "<device command>"
   ```

   The one for Apple also takes the two review screenshots of the subscriptions. Only those: add `subscriptions`.

4. Make the pictures, which takes 10 seconds. The words and colors are at the top of `make.ts`.

   ```sh
   node store/pictures/make.ts
   ```

5. Look at every one, also as small as in search results, about 120 points wide.

The door is our own drawing. To change it, edit `pictures/source/door.html`, and save it as a JPEG of 1200 by 1200.

## Subscriptions

One group, so nobody can pay twice. Prices are from the design and are set in the stores, never in the app.

|                                 | Yearly                                       | Monthly                                      |
| ------------------------------- | -------------------------------------------- | -------------------------------------------- |
| Apple product ID                | `stretch_plus_yearly`                        | `stretch_plus_monthly`                       |
| Google product ID and base plan | `stretch_plus`, `yearly`                     | `stretch_plus`, `monthly`                    |
| Display name                    | Oddquest+ Yearly                             | Oddquest+ Monthly                            |
| Description (Apple, 45 at most) | All journeys, extras, memories, and insights | All journeys, extras, memories, and insights |
| Price in the US                 | $39.99                                       | $9.99                                        |
| Trial                           | 14 days free, once per person                | None                                         |
| Level (Apple)                   | 1                                            | 1                                            |

- **Group display name:** Oddquest+
- **Google benefits (four, 40 characters each):** "Three swaps and three extras a day", "Every 30-day journey", "All your memories, with search", "Insights by category and over time"
- **RevenueCat:** entitlement `premium`, one current offering with the packages `$rc_annual` and `$rc_monthly`.
- **Billing grace period:** 16 days for all renewals at Apple. Leave Google's grace period and account hold as they are. The app keeps Oddquest+ on during it, and says that the payment failed.
- **Family Sharing:** off. It can't be turned off again, and it lowers what a family pays.
- **Age rating of each subscription (Google):** 18 and over. Texas wants one for everything an app sells, not only for the app.
- **App Review screenshot (Apple):** [yearly.jpg](./pictures/subscriptions/yearly.jpg) and [monthly.jpg](./pictures/subscriptions/monthly.jpg). Apple takes any size it takes for the listing, and nobody else sees it.
- **Review notes (Apple), for both:** "Opens the paid features of Oddquest. To see the offer: You tab, scroll down to Oddquest+, Your plan."

## Age rating

The terms require 18, so both stores must say so.

**Apple:** answer the questions as below. They give 9+ because of "Health or Wellness Topics". Then choose **Override to Higher Age Rating: 18+**, which Apple [requires](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/) when an app's own terms set a higher age.

| Question                                                         | Answer | Why                                                                                   |
| ---------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------- |
| Parental controls                                                | No     | The app has none                                                                      |
| Age assurance                                                    | Yes    | It asks Apple for the age range where the law requires that. Apple counts this API    |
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
- **Health apps (Google):** "My app doesn't provide any health features". Every app must answer. Challenges ask people to notice and try things. None guide stress, sleep, or meditation, and the app reads no health data. "Mindful" is one of five kinds of challenge, and Google lists mindfulness apps under stress management, so this is a judgment. The description carries Google's medical wording either way.
- **Ads (Google):** no ads. **Advertising ID:** not used. The app blocks the permission.
- **Data safety and privacy labels:** see [privacy-labels.md](./privacy-labels.md).
- **Copyright:** 2026 and the company's name.
