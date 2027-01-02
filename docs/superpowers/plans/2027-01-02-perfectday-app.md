# Best Day Yet app plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Best Day Yet runs on Ethan's phone, from the first visit to the weekly review, with a backup for anyone who signs in.

**Architecture:** `apps/mobile-perfectday` is an Expo app on the shared packages. The phone saves blocks, steps, ticks, reviews and a profile, shaped like the database tables. Everything else (done days, level, mood, what is due) is a plain function of those and the time.

**Tech stack:** Expo 58, React Native 0.88, React Navigation, Zustand with Immer, MMKV, Reanimated, `react-native-svg`.

**Spec:** `docs/superpowers/specs/2027-01-01-perfectday-first-version-design.md`

## Global constraints

- Node 24, pnpm. Versions of packages match `apps/mobile-stretch`.
- The code name is `perfectday`, the name on the phone "Best Day Yet", the app ID `com.eneff.bestdayyet`.
- At most one change a week that adds something, at most three blocks being learned, 10 done days in 14 to open the next.
- Levels come at 1, 3, 10, 25, 50, 90, 150, 220 and 300 done days, and never drop.
- A day ends at 3 am by the phone's clock.
- No percentage, no count of what is missing, no message that makes someone feel guilty.
- Text contrast of at least 4.5 to 1, buttons at least 44 points high (48 on Android), largest text size and screen readers work.
- What people write never goes into a log, a notification or an error report. Limits on the phone: 60 letters for a name, 300 for a why.
- Each pull request shows its screens before and after, and is merged only with Ethan's yes.

## Review focus

1. Someone ticks Night bathroom at 1 am: it counts for the evening before.
2. Someone opens the app after three weeks away: one step is offered, and nothing lists what was missed.
3. Someone removes a step that they ticked last week: last week stays as it was.
4. The clock or time zone changes between two ticks: no tick is lost, and no day counts twice.
5. The phone closes the app in the middle of a block: the ticks are still there.

Tasks 1 and 2 test all five.

## Pull request 1: the first morning

### Task 1: Data and rules

**Files:** create `src/types.ts`, `src/library/{blocks,validate}.ts`, `src/store/{store,actions}.ts`, and `src/rules/{day,due,done,level,mood}.ts`, each with tests.

**Produces:**

- `Block`, `Step`, `Tick`, `Review`, `ReviewChoice`, `Profile`: the database's columns in camel case, with times in milliseconds
- `getAppDay(now: number): string`: before 3 am it is the day before. It reads the clock with `getLocal`, so a change to summer time can't shift it
- `getDoneDays(state, blockId?): string[]`: days on which every step with `wasCore` was ticked, and at least one was
- `getLevel(doneDays: number): { level: number; next?: number }`
- `getDueBlock(state, now): Block | undefined`: the first block in order that isn't done today and whose time has come. Morning's time comes at 3 am and Night bathroom's at 6 pm; an own block's comes an hour before its reminder, or at 3 am without one
- `getMood(state, now): 'calm' | 'happy' | 'need' | 'sad'`
- Actions: `start(petName)`, `tick(stepId)`, `tickAll(blockId)`, `untick(stepId)`. The first tick of a block on a day saves a row for each step in use, so later changes don't touch that day
- Every change gives a row `Math.max(now(), updatedAt + 1)`

- [ ] Write the tests for these, the library check (a why and a grade for every step, a source for Strong and Good), and the five lines under Review focus. See them fail
- [ ] Write the code, and see them pass

### Task 2: First visit, Today, Done

**Files:** create the app's setup after `apps/mobile-stretch`, without Firebase, Sentry, PostHog, RevenueCat and Hot Updater; `src/theme.ts`; `src/pet/{Pet.tsx,shapes.ts}`; `src/{onboarding/FirstVisit,today/Today,today/Done}.tsx`.

- `Pet({ level, mood, size })` draws Sunling with the shapes from the design's generator. Each level adds petals. It breathes and hops, and stands still with "reduce motion"
- Fonts: Gabarito for headings, Figtree for text. Colors as in the drawings, light only

- [ ] Tests: the first visit ends on Today with two steps; ticking both leads to Done; the pet has a label for screen readers; the app opens where it was closed
- [ ] Build it, and see them pass
- [ ] Look at every screen on an iPhone and an Android emulator, also with the largest text
- [ ] Open the pull request with screenshots

## Pull request 2: building up

### Task 3: More than one block

**Files:** create `src/rules/ramp.ts`, `src/day/MyDay.tsx`, `src/blocks/{NextBlock,ReadyBlock,LongBlock,EditBlock}.tsx`.

**Produces:** `getOffer(state, now): 'block' | 'nothing'`, and actions `addBlock`, `addStep`, `useStep(stepId)` for "I do this", `editBlock`, `editStep`, `removeBlock`, `removeStep`, `waitWithBlock`

- [ ] Tests: no offer before 10 of 14 or with three being learned; "Not yet" waits 7 days; an own step uses the week's addition and "I do this" doesn't; removing empties what the person wrote and keeps its ticks; from six steps the long block shows one at a time
- [ ] Build, look at it on both systems, open the pull request

## Pull request 3: coming back

### Task 4: Misses, reviews, reminders

**Files:** create `src/rules/{misses,review}.ts`, `src/today/ComeBack.tsx`, `src/review/{Week,OneBlock}.tsx`, `src/reminders/plan.ts`; move Oddquest's reminder module to `shared/` in a pull request of its own first.

**Produces:** `getDayKind(state, day): 'done' | 'missed' | 'open' | 'skipped'`, `getWeekReview(state, week): { block: Block; kind: 'look' | 'well'; changes: ReviewChoice['choice'][] }[]`, `planReminders(state, now)`

- [ ] Tests: the first two missed days of a week are skipped and the third is a miss; at most three blocks to look at; one addition a week across all blocks; no reminder for a block that is done
- [ ] Simulate 60 days at three levels of effort: never more than one addition a week, and the level never drops
- [ ] Build, look at it on both systems, open the pull request

## Pull request 4: backup

### Task 5: Sign-in and sync

**Files:** create `src/data/{client,remote,rows,status,sync,account}.ts`, `src/you/{You,SignIn,DeleteAll}.tsx`, and a stand-in server for tests.

**Consumes:** `createSync` and `createStatus` from `@shared/sync`, `perfectday_push` and `perfectday_pull`.

- [ ] Tests against the real database inside Jest: two phones with different ticks end the same; on a tie the account wins; parents go before children when there are more than 500 rows; a phone that was used before signing in keeps its days; deleting the account leaves nothing on the phone or the server
- [ ] Build, look at it on both systems, open the pull request

## Ethan's phone

- [ ] A build for the phone through TestFlight. It needs an app in App Store Connect and Ethan's yes before each upload
- [ ] 21 days of use. It passes with a finished block on 14 of them
