# Stretch

One small new thing to do each day, and a place to remember it. An Expo app for iPhone and Android.

- What it should do: [design, Part 1](../../docs/superpowers/specs/2026-12-27-stretch-loop-design.md)
- Where the idea came from: [the first brief](./docs/brief.md). Where they differ, the design wins.
- For the stores: [listing](./store/listing.md), [privacy labels](./store/privacy-labels.md), [review notes](./store/review-notes.md)

## Set up once

You need a Mac with Node 24, pnpm 10, Xcode and its command line tools, CocoaPods, and, for Android, Android Studio with a virtual phone and Java 17.

1. From the root of the repo:

   ```sh
   nvm use 24
   pnpm install
   cd apps/mobile-stretch
   cp .env.example .env.local
   ```

2. Download two files from the Stretch project in the [Firebase console](https://console.firebase.google.com) and put them in this folder: `GoogleService-Info.plist` for iPhone and `google-services.json` for Android. Git ignores both, and native builds fail without them.

That is enough to run the app. Every service without a key is off, and buying uses a made-up store. To turn on accounts, statistics, or real purchases, fill in `.env.local`. Its comments say what each key is for. **Those values end up inside the app, so never put a secret there.**

## Run it

```sh
pnpm dev:ios       # or: pnpm dev:android
```

This makes the native project, builds the app, installs it on the phone you pick, and starts Metro. The first build takes a few minutes. After that, `pnpm dev` starts Metro alone, and changes to TypeScript appear in the app as you save.

Build again only when a native package, `app.json`, `firebase.json`, or a picture in `src/assets/images` changes. `ios/` and `android/` are made from those files and ignored by Git, so never edit them by hand. To start them over, run `pnpm build:mobile`.

**Usage statistics are off until someone says yes,** which the app asks on the first challenge's reward. Until then `track` keeps events in memory. Error reports are always on and never hold what someone wrote.

**Keep test data out of the live statistics.** All apps share one PostHog project. If your `.env.local` has its key, start Metro with it empty:

```sh
EXPO_PUBLIC_POSTHOG_KEY= EXPO_PUBLIC_SENTRY_DSN= pnpm dev
```

## Jump to any day or plan

In development, these links open any state of the app. Launch the app first.

```sh
xcrun simctl openurl booted 'stretch://test'                      # the test menu
xcrun simctl openurl booted 'stretch://test/day30'                # 30 days of memories
xcrun simctl openurl booted 'stretch://test/day14?store=trial'    # with a trial
xcrun simctl openurl booted 'stretch://test/new?open=Comfort'     # one step of the first visit
```

On Android: `adb shell am start -a android.intent.action.VIEW -d 'stretch://test'`. All names are in `src/testing/links.ts`. Production builds have none of this, and `pnpm check:bundle` proves it.

## Test it

```sh
pnpm test                       # all tests
pnpm exec jest src/today        # one folder
CI=true pnpm lint               # types and lint, without fixing
pnpm check:bundle               # no test tools in a production build, and Hermes accepts it
```

## Find your way around

| Folder                                                                             | What is in it                                                                             |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `src/challenges`                                                                   | The 500 challenges, the journeys, and how one is picked                                   |
| `src/rules`                                                                        | Days, streaks, points, and recaps, as plain functions                                     |
| `src/store`                                                                        | What the phone remembers                                                                  |
| `src/onboarding`, `today`, `memories`, `recap`, `insights`, `plus`, `you`, `legal` | The screens                                                                               |
| `src/ui`                                                                           | The parts screens are built from                                                          |
| `src/navigation`                                                                   | Which screen opens which                                                                  |
| `src/services.ts`                                                                  | The only file that names a vendor. See [shared services](../../shared/services/README.md) |
| `src/data`                                                                         | Saving to an account                                                                      |
| `src/testing`                                                                      | Test links and the made-up store                                                          |

Only `src/clock.ts` reads the real time, so tests and the test menu can move it.

## Build a release

Release builds need `EXPO_PUBLIC_ENVIRONMENT`. `staging` keeps the test links and allows missing keys. `production` stops if a key is missing, or if `legal/terms.md` or `legal/privacy.md` has a `[TO FILL IN]` blank.

**To try one on a simulator:**

```sh
export EXPO_PUBLIC_ENVIRONMENT=staging EXPO_PUBLIC_STAND_IN_STORE=true SENTRY_DISABLE_AUTO_UPLOAD=true
export EXPO_PUBLIC_POSTHOG_KEY= EXPO_PUBLIC_SENTRY_DSN= EXPO_PUBLIC_REVENUECAT_IOS_KEY= EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=
pnpm build:mobile

cd ios && xcodebuild -workspace Stretch.xcworkspace -scheme Stretch -configuration Release \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath build ARCHS=arm64 -quiet build
# ios/build/Build/Products/Release-iphonesimulator/Stretch.app

cd ../android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a -x uploadCrashlyticsMappingFileRelease
# android/app/build/outputs/apk/release/app-release.apk
```

RevenueCat's test key crashes release builds on purpose, so those two keys stay empty. The last part of the Android command keeps a test build from sending its code map to Firebase.

**For the stores**, set `EXPO_PUBLIC_ENVIRONMENT=production`, fill in every key, sign with the store's certificates, and archive in Xcode or run `./gradlew bundleRelease`. That has not been done yet. [Review notes](./store/review-notes.md) list what is missing.

After a native change, run `pnpm exec hot-updater fingerprint create` and commit `fingerprint.json`. It stops an over-the-air update from reaching an app it doesn't fit.

## Change the icon or the legal texts

- **Icon and launch screen:** edit the SVG files in `src/assets/images/source`, save each as a PNG of the same name one folder up, then run `pnpm build:mobile`. For example: `pnpm dlx sharp-cli@6.1.1 -i src/assets/images/source/icon.svg -o src/assets/images/icon.png`.
- **Terms and privacy policy:** change `legal/terms.md` or `legal/privacy.md`, then run `node src/legal/generate.ts`, which makes the text the app shows. A test fails while they differ. [eneff.com/stretch](../web-eneff-com/src/app/stretch) publishes the same files. While one has a `[TO FILL IN]` blank, the site is still published, but without the Stretch pages, and its build log says so. Previews show them.
