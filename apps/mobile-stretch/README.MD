# Oddquest

One small new thing to do each day, and a place to remember it. An Expo app for iPhone and Android.

- What it should do: [design, Part 1](../../docs/superpowers/specs/2026-12-27-stretch-loop-design.md)
- Where the idea came from: [the first brief](./docs/brief.md). Where they differ, the design wins.
- For the stores: [launch checklist](./store/launch.md), [listing](./store/listing.md), [privacy labels](./store/privacy-labels.md), [review notes](./store/review-notes.md)

## Set up once

You need a Mac with Node 24, pnpm 10, Xcode and its command line tools, CocoaPods, and, for Android, Android Studio with a virtual phone and Java 17.

From the root of the repo:

```sh
nvm use 24
pnpm install
cd apps/mobile-stretch
cp .env.example .env.local
```

That is enough to run the app. Every service without a key is off, buying uses a made-up store, and Firebase gets made-up files from `plugins/firebase`, which reach nobody. To turn on accounts, statistics, or real purchases, fill in `.env.local`. Its comments say what each key is for. **Those values end up inside the app, so never put a secret there.**

**Only for crash reports, statistics, and production builds:** ask Ethan for access to the project `eneff-stretch` in the [Firebase console](https://console.firebase.google.com). Put its `GoogleService-Info.plist` and `google-services.json` in this folder. Git ignores both. Then run `pnpm build:mobile`.

## Run it

```sh
pnpm dev:ios       # or: pnpm dev:android
```

This makes the native project, builds the app, installs it on the phone you pick, and starts Metro. The first build takes a few minutes. After that, `pnpm dev` starts Metro alone, and changes to TypeScript appear in the app as you save.

Build again only when a native package, `app.json`, `firebase.json`, `plugins`, `modules`, or a picture in `src/assets/images` changes. `ios/` and `android/` are made from those files and ignored by Git, so never edit them by hand. To start them over, run `pnpm build:mobile`.

**Usage statistics are off until someone says yes,** which the app asks on the first challenge's reward. Until then `track` keeps events in memory. Error reports are always on and never hold what someone wrote.

**Only a `production` build counts anything.** In `development` and `staging`, statistics stay off even after a yes, and "Send event" under "Check services" sends nothing. On your own phone, answer no in the store version. Error reports still go out, marked with the environment. To stop those too, start Metro with an empty key:

```sh
EXPO_PUBLIC_SENTRY_DSN= pnpm dev
```

## Jump to any day or plan

In development, these links open any state of the app. Launch the app first.

```sh
xcrun simctl openurl booted 'stretch://test'                      # the test menu
xcrun simctl openurl booted 'stretch://test/day30'                # 30 days of memories
xcrun simctl openurl booted 'stretch://test/day14?store=trial'    # with a trial
xcrun simctl openurl booted 'stretch://test/new?open=Comfort'     # one step of the first visit
```

On Android: `adb shell am start -a android.intent.action.VIEW -d 'stretch://test'`. All names are in `src/testing/links.ts`. Production builds have none of this, and `pnpm check:bundle` proves it. GitHub runs it for every change to the app.

## Test it

```sh
pnpm test                       # all tests
pnpm exec jest src/today        # one folder
CI=true pnpm lint               # types and lint, without fixing
pnpm check:bundle               # no test tools in a production build, and Hermes accepts it. Takes a minute
```

## Find your way around

| Folder                                                                             | What is in it                                                                                            |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/challenges`                                                                   | The 500 challenges, the journeys, and how one is picked                                                  |
| `src/rules`                                                                        | Days, streaks, points, and recaps, as plain functions                                                    |
| `src/store`                                                                        | What the phone remembers                                                                                 |
| `src/onboarding`, `today`, `memories`, `recap`, `insights`, `plus`, `you`, `legal` | The screens                                                                                              |
| `src/ui`                                                                           | The parts screens are built from                                                                         |
| `src/navigation`                                                                   | Which screen opens which                                                                                 |
| `src/services.ts`                                                                  | The only file that names a vendor. See [shared services](../../shared/services/README.md)                |
| `src/data`                                                                         | Saving to an account                                                                                     |
| `src/update`                                                                       | Asks people to update, or makes them. See [how to](../../shared/services/README.md#ask-people-to-update) |
| `src/age`, `modules/age-check`                                                     | The [age check](./store/review-notes.md#state-age-laws), where the law asks for one                      |
| `scripts/demo-account.ts`                                                          | Fills the account that app reviewers sign in with                                                        |
| `src/testing`                                                                      | Test links and the made-up store                                                                         |

Only `src/clock.ts` reads the real time, so tests and the test menu can move it.

## Build a release

Release builds need `EXPO_PUBLIC_ENVIRONMENT`. `staging` keeps the test links and allows missing keys. `production` stops if a key, a Firebase file, or one of Sentry's three values is missing, or if `legal/terms.md` or `legal/privacy.md` has a `[TO FILL IN]` blank.

**To try one on a simulator:**

```sh
export EXPO_PUBLIC_ENVIRONMENT=staging EXPO_PUBLIC_STAND_IN_STORE=true SENTRY_DISABLE_AUTO_UPLOAD=true
export EXPO_PUBLIC_POSTHOG_KEY= EXPO_PUBLIC_SENTRY_DSN= EXPO_PUBLIC_REVENUECAT_IOS_KEY= EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=
pnpm build:mobile

cd ios && xcodebuild -workspace Oddquest.xcworkspace -scheme Oddquest -configuration Release \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath build ARCHS=arm64 -quiet build
# ios/build/Build/Products/Release-iphonesimulator/Oddquest.app

cd ../android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a -x uploadCrashlyticsMappingFileRelease
# android/app/build/outputs/apk/release/app-release.apk
```

RevenueCat's test key crashes release builds on purpose, so those two keys stay empty. The last part of the Android command keeps a test build from sending its code map to Firebase.

### For the stores

Fill in every key in `.env.local`, with `EXPO_PUBLIC_ENVIRONMENT=production`.

Then make the file `.env.sentry-build-plugin` in this folder. The build sends its code map to Sentry with it. Without the map, nobody can read the crash reports.

```sh
SENTRY_ORG=
SENTRY_PROJECT=
SENTRY_AUTH_TOKEN=
```

Copy all three from [Sentry](https://sentry.io), and don't guess the names:

- `SENTRY_ORG`: Settings > General Settings > Organization Slug.
- `SENTRY_PROJECT`: Settings > Projects > this app's project > the slug. It is the project that `EXPO_PUBLIC_SENTRY_DSN` comes from. Ours are named `eneff-<app>`.
- `SENTRY_AUTH_TOKEN`: Settings > Organization Tokens > Create New Token. Sentry shows it only once.

**The token is a secret.** Git ignores this file, so keep it there: never in `.env.local`, whose values end up in the app, and never in `app.json`.

Open a new terminal, because `SENTRY_DISABLE_AUTO_UPLOAD` from a trial build would leave the map out without a word. Then run `pnpm build:mobile`.

- **iPhone:** open `ios/Oddquest.xcworkspace` in Xcode. Choose your team, then Product > Archive, then Distribute App. Archive stops with "Your team has no devices" until an iPhone is connected once, or added under [Devices](https://developer.apple.com/account/resources/devices/list).
- **Android:** make an upload key once, and keep the file and its password safe. Google asks for the same key for every update.

  ```sh
  keytool -genkeypair -keystore ~/stretch-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
  ```

  Then build. The file is `app/build/outputs/bundle/release/app-release.aab`.

  ```sh
  read -rs "PASSWORD?Password of the key: "
  cd android && ./gradlew bundleRelease -Pandroid.injected.signing.store.file="$HOME/stretch-upload.jks" \
    -Pandroid.injected.signing.store.password="$PASSWORD" -Pandroid.injected.signing.key.password="$PASSWORD" \
    -Pandroid.injected.signing.key.alias=upload
  ```

No store build has been made yet, only test builds for TestFlight. The [launch checklist](./store/launch.md) has it in its place among everything else.

After a native change, run `pnpm exec hot-updater fingerprint create` and commit `fingerprint.json`. It stops an over-the-air update from reaching an app it doesn't fit.

## Change the icon or the legal texts

- **Icon and launch screen:** edit the SVG files in `src/assets/images/source`, save each as a PNG of the same name one folder up, then run `pnpm build:mobile`. For example: `pnpm dlx sharp-cli@6.1.1 -i src/assets/images/source/icon.svg -o src/assets/images/icon.png`.
- **Terms and privacy policy:** change `legal/terms.md` or `legal/privacy.md`, then run `node src/legal/generate.ts`, which makes the text the app shows. A test fails while they differ. [eneff.com/oddquest](../web-eneff-com/src/app/oddquest) publishes the same files. While one has a `[TO FILL IN]` blank, the site is still published, but without the Oddquest pages, and its build log says so. Previews show them.
