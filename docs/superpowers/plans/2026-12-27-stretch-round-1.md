# Stretch Round 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. The `stretch-loop` skill runs it as step 1 of round 1. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Stretch app, from onboarding to Stretch+, so the loop has something whole to grade.

**Architecture:** Rules are plain functions over a list of entries. One persisted store holds the person's data on the phone, and everything else is worked out from it. Screens read the store and call `services`; they never name a vendor. Sync copies entries to Supabase when someone is signed in.

**Tech Stack:** Expo 58, React Native 0.88.2, TypeScript, Zustand 5.1.0, MMKV 4.3.2, React Navigation 7, Reanimated 4.7.1, Supabase, RevenueCat 11, Jest.

**Spec:** `docs/superpowers/specs/2026-12-27-stretch-loop-design.md`, Part 1

## Global Constraints

- Work on `feat/stretch-app` with Node 24. Paths below start at `apps/mobile-stretch/src` unless they start with `shared` or `docs`.
- `type`, not `interface`; arrow functions; named exports; no `export *`. UI comes from `@shared/components`.
- Rules take `now` or `today` as an argument. Only `clock.ts` reads the real time.
- A day is a local calendar day, written `YYYY-MM-DD`. Move between days with the calendar, never by adding 86,400,000.
- Notes, photos, and answers never go into analytics properties or error context.
- Everything tappable is at least 44 by 44 points on iPhone and 48 by 48 on Android.
- No copy claims to treat a condition or to be proven to slow time. No fake discount, countdown, or guilt.
- Price copy always comes from the store, never from the code.
- Every task ends with `CI=true pnpm turbo lint test --parallel` passing, then a commit.

## Review Focus

1. The clock goes back, or the person flies west: no day is counted twice, and no streak is lost (Task 2).
2. Two quick taps on Done or Buy: one entry and one purchase (Tasks 8 and 10).
3. The store is slow or offline when the offer opens: the offer says so, and the free plan is one tap away (Task 10).
4. Notifications are refused: onboarding continues, and Settings shows Off and how to turn them on (Tasks 7 and 11).
5. The phone closes the app while someone is writing a note: the draft is still there (Task 8).

## Order

Tasks 1, 2, and 5 can run at the same time. Then 3, then 4, then 6. Tasks 7 to 11 share the navigation file, so each adds its screens in its own file under `navigation/groups/`. Task 12 and 13 can start after 6.

---

### Task 1: A look of its own that everyone can read

**Files:** Modify `shared/components/src/{Text/Text,Button/Button,Theme/useTheme,Card/Card}.tsx`, `shared/store/src/slices/sliceApplication.ts`. Create `shared/components/src/Theme/configureTheme.ts`, `shared/components/src/Theme/useReducedMotion.ts`, `theme.ts`, tests beside each.

**Produces:**

- `configureTheme(palette: Partial<Record<Theme, Partial<Record<ColorName, string>>>>): void`, called once in `index.tsx`. Apps that never call it look as they do today.
- `useReducedMotion(): boolean`
- `application.themePreference: 'dark' | 'light' | 'system'`, starting at `light` so the other apps do not change. Stretch sets `system` on first launch.
- `Button` accepts `size?: 'large' | 'medium'` and `accessibilityHint?: string`

- [ ] Write failing tests: a configured color replaces the default in both themes; `system` follows the phone and changes with it; `Text` grows with the phone's text size; `Button` has role `button`, its title as its name, and `disabled` and `busy` states; a medium button is at least 44 points tall, 48 on Android.
- [ ] Implement. Stretch's palette is warm: a dusk gradient from coral to violet for the day's challenge, cream and deep plum backgrounds. Test every text and background pair at 4.5:1 in `__tests__/theme.test.ts`.
- [ ] Run the whole repo's checks, because Legacy and MindLoop use these files. Commit.

### Task 2: The rules

**Files:** Create `clock.ts`, `rules/{days,streak,points,recap}.ts`, `types.ts`, tests in `rules/__tests__/`.

**Produces:**

```ts
export type Category =
  'adventurous' | 'creative' | 'mindful' | 'reflective' | 'social';
export type Comfort = 1 | 2 | 3; // gentle, open, bold
export type Exclusion = 'goingOut' | 'physical' | 'spending' | 'strangers';
export type Rating = 1 | 2 | 3 | 4 | 5;
export type Entry = {
  challengeId: string;
  day: string;
  deletedAt?: number;
  finishedAt?: number;
  id: string; // uuid
  longer?: Rating;
  note?: string;
  photo?: string; // stays on this phone
  source: 'daily' | 'extra' | 'first' | 'journey';
  status: 'active' | 'done' | 'swapped';
  updatedAt: number;
};
export const getDay: (now: number) => string;
export const addDays: (day: string, count: number) => string;
export const getStreak: (
  entries: Entry[],
  today: string,
) => { current: number; longest: number; restsLeft: number; total: number };
export const getPoints: (entry: Entry) => number;
export const getLevel: (points: number) => {
  level: number;
  next: number;
  progress: number;
};
export const getMeter: (entries: Entry[], today: string) => number; // 0 to 100
export const getRecap: (input: {
  entries: Entry[];
  paces: { day: string; pace: Rating }[];
  week: string;
}) => Recap;
```

**Decided:**

- An active day has at least one `done` entry. `current` counts active days in the chain, not calendar days. A week runs Monday to Sunday. The chain holds while each week has at most two missed days. Today is not missed until it ends. Days before the first entry never count as missed.
- Points: 10 for finishing, 5 for answering, 5 for a note or photo. Levels are per category and start at 0, 50, 150, 300, and 500 points; each step is 50 longer than the last.
- The meter averages the last 7 days: `longer / 5` for each active day, 3 of 5 when unanswered, 0 for a missed day, using the day's best entry.
- `Recap` is `{ activeDays, bestEntry, change, categories, week }`. `change` is this week's pace minus the starting pace, or `undefined` until it is answered.

- [ ] Write failing tests: 5 active days with 2 missed keep the chain and a third miss ends it; missing Sunday and Monday uses one rest from each week; a clock set back two days gives the same streak; two entries on one day count once; crossing both daylight saving changes in `America/Los_Angeles` moves one day at a time; 20 points at most for one entry; 49 points is level 1 and 50 is level 2.
- [ ] Implement, run, commit.

### Task 3: Challenges

**Files:** Create `challenges/{types,validate,pick,journeys}.ts`, `challenges/library/{adventurous,creative,mindful,reflective,social}.ts`, tests.

**Produces:**

```ts
export type Challenge = {
  category: Category;
  comfort: Comfort;
  cost: 'free' | 'small';
  easier?: string; // a version for limited mobility
  exclusions: Exclusion[];
  id: string;
  minutes: number;
  season?: 'summer' | 'winter';
  text: string;
  why: string;
};
export type Choices = {
  comfort: Comfort;
  exclusions: Exclusion[];
  interests: Category[];
};
export const pickDaily: (input: {
  choices: Choices;
  entries: Entry[];
  seed: string;
  today: string;
}) => Challenge;
export const pickExtras: (input: {
  category?: Category;
  choices: Choices;
  entries: Entry[];
  minutes?: number;
  today: string;
}) => Challenge[];
export const journeys: {
  days: string[];
  id: string;
  text: string;
  title: string;
}[];
```

**Decided:**

- `pickDaily` gives the same answer all day for the same `seed`. It leaves out anything done within 90 days or swapped within 14, avoids yesterday's category, and picks comfort at the chosen level about 6 times in 10 and below it otherwise. Categories people finish and rate high come up more, up to twice as often. If nothing is left, it repeats what was done longest ago.
- Journeys: 30 Days of Courage, 30 Days of Noticing, 30 Days of Play. Each climbs from comfort 1 to 3, and its last day looks back.
- Round 1 has at least 150 challenges, 30 per category. The onboarding one-minute challenges are five of them, one per category, that work sitting down anywhere.

- [ ] Write failing tests: ids and texts are unique; every journey id exists; `validate` flags alcohol, trespassing, fasting, and unlabeled spending; 365 days of picks for each of the 48 combinations of comfort and exclusions never break an exclusion or repeat within 90 days while anything is left; the same day gives the same challenge.
- [ ] Write the picker, then the library: one agent per category writes, and a different agent reads each against rubric checks C1 to C4, C7, and C8.
- [ ] Run, commit.

### Task 4: What the phone remembers

**Files:** Create `store/{store,migrate,actions}.ts`, `store/selectors.ts`, tests.

**Consumes:** Tasks 2 and 3. **Produces:** `useStretch`, with state:

```ts
export type StretchState = {
  choices: Choices;
  drafts: Record<string, string>;
  entries: Record<string, Entry>;
  journey?: { id: string; startedOn: string };
  offers: { lastShownOn?: string; recapShown: boolean; lapseAsked: boolean };
  onboarding: { finishedAt?: number; step: OnboardingStep };
  owner?: string; // the account this data belongs to
  paces: { day: string; pace: Rating }[];
  reminder?: { hour: number; minute: number };
  settings: { statistics: boolean };
  version: 1;
};
export type OnboardingStep =
  | 'welcome'
  | 'interests'
  | 'comfort'
  | 'pace'
  | 'challenge'
  | 'reminder'
  | 'offer';
```

and actions `finish(id, { longer?, note?, photo? })`, `saveDraft(id, text)`, `swap(id)`, `startExtra(challengeId)`, `startJourney(id)`, `setChoices`, `setReminder`, `goToStep`, `removeAll()`.

**Decided:** its own MMKV file, `stretch`. Finishing an entry twice changes nothing. Photos are copied into the app's own folder. Free people swap once a day, Stretch+ three times.

- [ ] Write failing tests: a saved state from version 0 opens; a damaged file starts fresh and reports an error without content; finishing twice gives one entry and one set of points; swap limits by plan; `removeAll` deletes photos and drafts too.
- [ ] Implement, run, commit.

### Task 5: Payments and reminders in shared services

**Files:** Modify `shared/services/src/{types,createServices}.ts`, `shared/services/src/providers/{revenuecat,expoNotifications}.ts`, `shared/services/src/check/ServicesCheck.tsx`, `shared/services/README.md`, tests.

**Produces:**

```ts
export type Package = {
  id: string; price: string; title: string;
  amount: number; currency: string; period: 'lifetime' | 'month' | 'other' | 'week' | 'year';
  trialDays?: number; // only when this person can still have it
};
export type Subscription = { endsAt?: number; isActive: boolean; isTrial: boolean; packageId?: string; willRenew: boolean };
// PurchasesProvider gains:
getSubscription: (entitlement: string) => Promise<Subscription>;
manage: () => Promise<void>; // opens the store's own page
onChange: (listener: () => void) => () => void;
// RemindersProvider gains:
setOnce: (reminder: { at: number; body: string; id: string; title: string }) => Promise<'denied' | 'granted'>;
cancelAll: (prefix: string) => Promise<void>;
getPermission: () => Promise<'denied' | 'granted' | 'unasked'>;
```

- [ ] Write failing tests with RevenueCat's real shapes: yearly with a trial, a trial already used, cancelled but still active, expired, a week or month period on both stores; `setOnce` in the past is refused; `cancelAll` leaves other reminders alone; an app without purchases gets `isActive: false`.
- [ ] Implement, update the README's table, run the whole repo's checks, commit.

### Task 6: The test menu and the stand-in store

**Files:** Create `testing/{TestMenu.tsx,standInStore,scenarios}.ts`, `access.ts`; modify `services.ts`, `navigation/index.tsx`; tests.

**Produces:**

- `standInStore(): PurchasesProvider & { set(state: StandIn): void }` with `StandIn = 'cancelled' | 'expired' | 'failing' | 'free' | 'offline' | 'plus' | 'refunded' | 'trial' | 'trialUsed'`. Its prices are $39.99 a year with 14 trial days and $9.99 a month.
- `useAccess(): { isPlus: boolean; subscription: Subscription }`, which keeps the last known answer offline until `endsAt`.
- Scenarios: day 1, 2, 7, 14, and 30, a missed week, a year of memories, each `StandIn`, and moving the clock by days or hours.
- A link for each, `stretch://test/<scenario>`, so a walk starts in seconds.

- [ ] Write failing tests: each scenario produces its stated streak, level, and access; with `EXPO_PUBLIC_ENVIRONMENT=production`, the exported bundle contains none of `standInStore`, `TestMenu`, or `stretch://test`.
- [ ] Implement, run, commit.

### Task 7: First visit

**Files:** Create `navigation/groups/onboarding.tsx`, `onboarding/{Welcome,Interests,Comfort,Pace,FirstChallenge,ReminderTime}.tsx`, `reminders.ts`, tests.

**Produces:** `planReminders(input: { entries: Entry[]; now: number; reminder: { hour: number; minute: number } }): Reminder[]` for the next 14 days, each worded differently. It is planned again on every open and after finishing, so today's is dropped once today is done.

**Decided:** the order and questions in the design. Progress shows as rings. Welcome offers "I already have an account". The reminder defaults to 9:00 in the morning. The fourteenth unanswered reminder says the app will now stay quiet, and none follow it.

- [ ] Write failing tests: finishing each step from a cold start resumes there; going back keeps answers; refusing notifications still reaches the offer; no question can be skipped into an impossible state; no two reminders in a row share their words.
- [ ] Implement, walk it on the iPhone SE, commit.

### Task 8: Today

**Files:** Create `navigation/groups/tabs.tsx`, `today/{Today,Challenge,Reflect,Reward}.tsx`, tests.

**Decided:** tabs are Today, Memories, and You. Finishing takes three taps: Done, an answer, and Finish. Photos come from the camera or the library, and permission is asked only when chosen. The reward shows points, level, meter, and rest days left, then "See you tomorrow". Coming back after 7 or more days shows a welcome with the kept total above today's challenge.

- [ ] Write failing tests: the main path from open to reward; two quick taps on Done make one entry; the draft returns after a restart; midnight passing while the app is open brings the new day without losing the open one; reduced motion replaces the reveal with a fade.
- [ ] Implement, walk it, commit.

### Task 9: Memories, recap, and insights

**Files:** Create `memories/{Memories,Memory,Search}.tsx`, `recap/{Recap,ShareCard}.tsx`, `insights/Insights.tsx`, tests.

**Decided:** the recap appears on the first open from Sunday at 17:00, asks "How fast did last week go by?", and stays in Memories. The shared picture holds the active days, categories, and one challenge's text, with "Stretch" and its store link; a note or photo goes in only when chosen for that picture. Free people see 30 days, then a row that says how many older memories are kept safe. Memories use a recycled list.

- [ ] Write failing tests: a week that did not improve says so kindly; a week with no entries gets no recap; the card never holds a note by default; day 31 is counted but not shown on the free plan.
- [ ] Implement, check scrolling with a year of memories, commit.

### Task 10: Stretch+

**Files:** Create `plus/{Offer,Extras,Journeys,Lapse}.tsx`, `plus/{canShowOffer,offerCopy}.ts`, tests.

**Produces:** `canShowOffer(input: { offers: StretchState['offers']; today: string; trigger: 'feature' | 'onboarding' | 'recap' }): boolean`

**Decided:**

- The offer names the person's interests and what they just finished, lists the four paid features, and shows yearly first. The yearly price is the largest price on the screen. Under the button: "14 days free, then $39.99 a year. Cancel anytime in Settings." with the store's own price. Someone who already used the trial sees "Subscribe" and no mention of one.
- A cancelled store window returns to the offer with nothing lost. A failure says what happened and offers to try again.
- Starting a trial plans one reminder for two days before it ends, and cancelling it removes that reminder.
- After a lapse, the app asks why once, with five answers and Skip. Everything written stays.

- [ ] Write failing tests: every `StandIn` state gives the right offer and access; prices in the copy come from the package, in another currency too; two quick taps make one purchase; the offer shows once a day but always for a tapped feature; a store that takes over 8 seconds shows a retry and a way to the free plan.
- [ ] Implement, walk every state, commit.

### Task 11: You, accounts, and sync

**Files:** Create `you/{You,Account,Export,DeleteAccount}.tsx`, `data/{sync,entries}.ts`, `shared/services/supabase/migrations/20261228000000_stretch.sql`, tests. Remove `navigation/screens/{Home,Profile}.tsx`.

**Produces:** `syncNow(): Promise<void>`, and `mergeEntries(local: Entry[], remote: Entry[]): Entry[]`, where the newest `updatedAt` wins and a deletion counts as an edit.

**Decided:**

- Tables `stretch_entries` and `stretch_profiles` follow the pattern in the shared services README. `photo` has no column. A `stretch_push(entries jsonb)` function writes only rows that are newer. Reading uses a server time, so a phone with a wrong clock misses nothing.
- Sync runs on open, after finishing, and when the connection returns.
- Signing in with data on the phone adds it to the account, unless `owner` is someone else. Then that data stays hidden, and theirs loads.
- The export is a folder with `stretch.json`, a readable `stretch.html`, and the photos, handed to the phone's share sheet.
- Deleting says that the subscription is separate, with a button to manage it.

- [ ] Write failing tests for `mergeEntries`, a second person signing in on the same phone, and statistics turned off before anything is sent.
- [ ] Test the migration on a local Supabase (`colima start`, then `pnpm dlx supabase start --workdir shared/services`): two accounts cannot read or change each other's rows, an older row never replaces a newer one, and deleting the account empties both tables.
- [ ] Stop and ask Ethan before applying it to the shared project. Continue with everything else meanwhile.
- [ ] Implement, run, commit.

### Task 12: Measuring revenue

**Files:** Modify `services.types.ts`. Create `analytics.ts`, `docs/measuring.md` in the app, tests. Create `ltv.json` and `ltv.md` in `~/Documents/eneff/stretch-loop/`.

**Decided:** events are `onboarding_step_finished`, `challenge_finished`, `challenge_swapped`, `reflection_answered`, `recap_viewed`, `recap_shared`, `offer_viewed`, `offer_closed`, `trial_started`, `purchase_finished`, `purchase_failed`, `restore_finished`, `lapse_answered`. Properties are ids, categories, counts, and plan names only. Renewals, cancellations, and refunds come from RevenueCat's own PostHog connection, joined by the same user id, including for people without an account.

- [ ] Write failing tests: each event fires once on its path; no property can hold free text, enforced by types and by a test that walks every path with a marker word in the note.
- [ ] Write the LTV model from `tooling/stretch-loop/BENCHMARKS.md`: low, expected, and high cases, each assumption with its source, 15% store fees, and results per paying customer over 24 months and per install by day 60. Free-plan apps have a median of $0.38 per install against the design's goal of $0.66, so show what has to be true to close that gap.
- [ ] Commit the repo's part.

### Task 13: Ready for the stores

**Files:** Create `apps/mobile-stretch/store/{listing,review-notes,privacy-labels}.md`, `legal/{terms,privacy}.md`, new icon and launch images; modify `app.json`, `README.MD`; tests.

**Decided:** `supportsTablet` becomes `false`. The app is rated for adults. Terms and privacy are drafts for Ethan to approve; the app opens them inside until they have a web address. The README opens with how to run the app, and the brief moves to `docs/brief.md`.

- [ ] Check the listing and the app against the current text of Apple's review guidelines and Google Play's subscription and health policies, one by one, and record each answer in `review-notes.md`.
- [ ] Make release builds for the iPhone simulator and Android, and walk the first visit on each. Commit.

### Task 14: Put it together

- [ ] Add one automated test per task in the `stretch-loop` skill's list, in `__tests__/tasks/`, each driving the real store and screens with the stand-in store.
- [ ] Walk all eight tasks once on an iPhone and once on Android. Fix what stops someone from finishing; leave the rest for the graders.
- [ ] Run the whole repo's checks and `CI=true pnpm format`. Commit and return to the `stretch-loop` skill at step 2.

## Needed from Ethan

| Before             | What                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| Task 10 is graded  | RevenueCat test products at $39.99 a year and $9.99 a month                                       |
| Task 11 goes live  | A yes to adding Stretch's two tables to the shared Supabase project                               |
| Task 12 is graded  | RevenueCat connected to PostHog                                                                   |
| Trials are proven  | An active Apple Developer membership and a Google Play developer account, with test subscriptions |
| A store submission | Approval of the price, terms, and privacy policy, and a check on a real phone                     |
