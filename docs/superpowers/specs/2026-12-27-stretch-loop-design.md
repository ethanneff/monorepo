# Stretch build loop design

Two things get built: an AI loop, and the Stretch app that the loop produces. The product brief is `apps/mobile-stretch/README.MD`. Where this document differs from it, this document wins.

## Why

Ethan wants a feature-complete Stretch app without steering every round. The app should attract people, keep them, and earn a high lifetime value (LTV) from each customer.

## Goals

- **Loop:** build, grade, rank, fix and repeat until every category scores over 9. Each round also makes the next one faster.
- **App:** onboarding, a habit-forming daily loop, payments, accounts and settings all work on iPhone and Android.
- **Revenue:** at least $33 per paying customer over 24 months, after store fees, inside the brief's $25 to $40 range. Also at least $0.50 per install by day 60, before fees. Ethan lowered both on December 29, 2026, from $40 and $0.66.

## Non-goals for the first version

- Leaderboards, community quests, wearables, location or AR challenges
- Home-screen widgets
- Challenges written by AI while the app runs
- Web and iPad. Tablet support is on today and gets turned off.
- Countries other than the US, and languages other than English

## What would make it a failure

- High scores for an app that people don't enjoy or that breaks on a real phone.
- Revenue from tricks: hidden prices, fake discounts, guilt messages, a hard-to-find close button, or paying to repair a streak.
- Challenges that are unsafe, embarrassing or impossible for some people.
- Any claim to treat a condition or to be proven to slow time. The app may say that new experiences are often remembered as longer, which [research supports](https://pubmed.ncbi.nlm.nih.gov/14640847/).

---

# Part 1: The app

Stretch is for adults, 18 and over.

## First visit

1. **Welcome.** One sentence on the idea.
2. **Interests:** social, creative, mindful, adventurous, reflective.
3. **Comfort level,** from gentle to bold, plus things to leave out: talking to strangers, physical activity, spending money, going out.
4. **Starting point:** "How fast did last week go by?" The weekly recap asks it again and shows the change.
5. **A one-minute challenge, right now,** then its reflection. People feel the idea before they see a price.
6. **Reminder time.** The app explains why before the phone asks for permission.
7. **Stretch+ offer,** with a 14-day free trial. Closing it leads to the free plan.

No account is needed. Leaving halfway returns to the same step.

## The daily loop

1. **Cue.** A reminder at the chosen time.
2. **Reveal.** Today's challenge, with its category and how long it takes. Swap it if it doesn't fit.
3. **Do it,** and optionally add a note or photo.
4. **Reflect.** "Did today feel longer?" on a five-step scale.
5. **Reward.** Points, category levels, the Time Expansion Meter, and the day saved as a memory.

**Keeping people:**

- The streak counts active days and allows two rest days a week, free for everyone. After a longer break, the app welcomes people back and keeps their total.
- A weekly recap shows the week's memories and how it compared with the starting point. It can be shared as an image that leaves out notes and photos unless the person adds them.
- Challenges adapt to what people finish, swap and rate. A finished challenge doesn't come back within 90 days, or 30 in a journey that would otherwise leave its subject, and a swapped one within 14. The narrowest set of choices still has at least 90 challenges.

## Free and paid

|                                        | Free                                | Stretch+                                         |
| -------------------------------------- | ----------------------------------- | ------------------------------------------------ |
| Daily challenge                        | One, with one swap a day            | One, with three swaps a day                      |
| Extra challenges                       | No                                  | Up to three a day, by category or time available |
| Journeys, such as "30 Days of Courage" | First three days of one             | All                                              |
| Memories                               | Last 30 days shown, nothing deleted | All, with search                                 |
| Insights                               | Weekly recap                        | Trends by category and over time                 |

**Journeys:** three at launch, 30 days each, built mostly from the 500 challenges. An active journey replaces the daily challenge. The brief's separately sold packs become part of Stretch+.

**Price:** $39.99 a year with a 14-day trial, shown first, or $9.99 a month without a trial. This replaces the brief's $4.99 a month. The [medians for health and fitness apps](https://www.revenuecat.com/state-of-subscription-apps-2026/) are $39.94 and $9.99, and yearly customers stay far longer than monthly ones (28% against 8% after a year, across all categories).

**Why 14 days:** it's long enough for two weekly recaps, so people see their own result before they pay. It costs little in conversion: [35.4% of 10 to 16 day trials become paid](https://www.revenuecat.com/state-of-subscription-apps-2026/), against 37.4% for 5 to 9 days and 25.5% for 4 days or fewer.

**The offer appears** at the end of onboarding, when someone taps a paid feature, and after the first weekly recap. At most once a day, except when someone taps a paid feature.

**It always shows** the full price as the largest price, the trial length, what happens when the trial ends, restore, terms, privacy and a visible close button. The app reminds people two days before a trial ends.

**When someone cancels or lapses,** they keep everything they wrote and return to the free plan. The app asks why once.

## Accounts, data and settings

- **Sign-in is optional,** using the emailed code that already exists. It backs up progress and notes and restores them on another phone. Photos stay on the phone, and the app says so.
- **Everything works offline.** Changes sync later. If two phones disagree, the newest edit of each entry wins.
- **Signing out** asks whether to keep or remove what's on this phone. Kept data shows again only for the same account.
- **Deleting an account** offers an export first, then removes everything from the server and the phone, including photos.
- **Settings:** interests, comfort, exclusions, reminder, light, dark or system theme, manage subscription, restore, export, usage statistics on or off, sign out, and delete account.
- **Notes, photos and reflection text never reach** analytics or error reports.

## Challenges

500 challenges ship inside the app, as the brief asks. AI writes them, and separate reviewers check them. Each has a category, comfort level, duration, cost, exclusion tags and a version for people with limited mobility where one is needed. None may involve danger, breaking a law, trespassing, pressuring other people, alcohol or drugs, or restricting food. Round 1 needs at least 150, and the app is not finished before 500.

## What exists today

- Stretch has placeholder screens. Its services file already connects login, payments, reminders, analytics, error reports and updates.
- The `stretch-stuffs` branch has a November prototype with fake data. Use its screens as reference for the flow, not as code.
- **Payments need extending.** The shared payments service returns only an ID, price and title. The offer also needs the billing period and trial, including whether this person can still get one, and when a subscription was cancelled or ends.
- **Reminders need extending.** The shared service supports one repeating daily message. The trial reminder needs a dated one.
- **Renewals happen while the app is closed,** so RevenueCat must report them to PostHog directly. Nothing connects the two yet.
- **The theme** doesn't follow the phone's setting yet.
- Shared packages also serve Legacy and MindLoop, so their checks must pass after every shared change.

---

# Part 2: The loop

## Approaches

1. **One lead agent with a saved record, and fresh agents for each job (picked).** It can use the simulators, change its own process between rounds, and resume after an interruption. The lead must keep its own context small, so everything lives in the record.
2. **A script that starts a new AI session each round.** Very hard to derail, but it can't use the simulator panel, and it's harder to watch or steer.
3. **A fixed parallel workflow.** The fastest single round, but the steps are set in advance, so it can't improve itself.

Ethan left this choice to the builder.

## Roles

- **Lead:** runs rounds, assigns work and keeps the record. Never grades.
- **Builders:** fix assigned problems, test-first, without editing the same files at the same time.
- **Checkers:** run the automated checks and walk the tasks on simulators, saving screenshots and logs.
- **Graders:** new agents every round, and they can't edit. They get the app, Part 1 of this design, the rubric, the evidence and the list of settled problems. They don't get earlier scores, the target, or what changed.

## One round

1. **Build.** Round 1 builds the complete app, including Stretch+. Later rounds take the top of the ranked list.
2. **Check.** Types, lint, tests, then the tasks below on an iPhone SE, an iPhone 18 Pro and a small Android phone, in light, dark and the largest text size.
3. **Grade** all categories.
4. **Verify.** Someone other than the grader confirms each problem. False ones are dropped and repeats are joined.
5. **Rank** by harm, then by how many people it affects, then by effort. Harm runs: can't finish, loses money or data, misled, slowed, looks off. Revenue problems rank by their expected effect on LTV within the same level of harm.
6. **Speed up.** Time every step, find the slowest, and make one change. The next round's timings show whether it worked. If not, undo it.
7. **Record** a scorecard: scores and how they moved, open problems, what was fixed, time per step, the speed change, and what wasn't covered. Then commit.

## Categories

| Category              | What graders check                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------- |
| Onboarding            | Time to first challenge, drop-off risks, value before price, resuming halfway                |
| Habit loop            | Cue, action, reward and reason to return on days 1, 2, 7, 14 and 30, and after a missed week |
| Revenue               | See below                                                                                    |
| Ease of use           | Every task finishes without a wrong turn or dead end                                         |
| Visual design         | One look, clear hierarchy, both themes, the brief's soft and warm style                      |
| Accessibility         | Contrast, tap size, screen reader, largest text, reduced motion                              |
| Challenge quality     | Safe, specific, doable, varied, matched to choices                                           |
| Speed and reliability | Launch time, smoothness, offline, restarts, clock and time zone changes                      |
| Privacy and security  | Data rules, what is sent where, deletion, no secret keys in the app                          |
| Code and tests        | Repo standards, clear structure, tests that catch real failures                              |
| Store readiness       | Store rules, listing text and screenshots, terms, privacy policy and labels                  |

### Revenue

- **Buying works:** buy, cancel, fail, restore, trial used before, expire, and refund.
- **The offer** meets every rule above and Apple's [subscription requirements](https://developer.apple.com/app-store/subscriptions/).
- **Each paid feature** gives a reason to pay in week one and a reason to stay in month six.
- **Price and trial** hold up against current benchmarks, with sources.
- **The LTV model** states each assumption and its source, with low, expected and high cases. The expected case reaches both revenue goals.
- **Attracting people:** the listing and the shared recap make the idea clear to someone new.
- **Measurement:** every step from install to renewal is tracked, so real numbers can replace the model.

## Scoring

The rubric lists 6 to 12 checks per category, drawn from published standards such as Apple's and Google's guidelines and WCAG. It is written and fixed before round 1.

- Every category starts at 10. Each confirmed problem takes away 5 (someone can't finish), 2 (many people are hurt), 0.75 (a flaw people notice) or 0.1 (polish). Over 9 therefore allows one noticeable flaw and a little polish, and nothing worse.
- A check with no evidence takes away 1, so nothing scores well by being skipped.
- A script (`tooling/stretch-loop`) does the arithmetic. Nobody picks a score.
- The rubric can become stricter but not easier. After a change, earlier rounds are scored again so they compare.
- A true problem can be settled, with a reason, only when it is polish or this design chose it.

**Tasks to walk:** first visit to first challenge; an ordinary day; returning after a missed week; start a trial, cancel it, and lapse; buy, delete the app, and restore; sign in on a second phone; a full day offline; delete the account.

A test menu, absent from production builds, jumps to any day, streak or subscription state, so day 30 takes seconds to reach.

## Making rounds faster

Speed changes may not remove a check, skip a task or shrink the evidence. Known starting points:

- Rebuild the native app only when native code changes.
- Run graders at the same time.
- Regrade only the categories a round could affect, with a full regrade every third round and at the end.
- Turn a repeated walk into an automated test.

## Stopping

- **Done:** every category is over 9 in a full regrade, and a second, new set of graders agrees. If they don't, their problems go on the list and the loop continues.
- **Pause for Ethan:** after two rounds in a row in which the lowest score doesn't rise and the number of open problems doesn't fall, after 10 rounds, or when nothing can continue without him.
- **Waiting on Ethan:** a check that only he can unblock is listed separately and costs no points. The final report says "done except for" and names each one.

## Safety

- The loop works in its own copy of the repo, on `feat/stretch-app`, started from the shared services work (PR #21) once that thread's changes are committed.
- It commits and pushes to that branch each round, in a draft pull request on top of PR #21, as Ethan asked. The GitHub repo is public, so the unfinished app and its challenges are too.
- The scorecards, problem lists and LTV model stay outside the repo, in `~/Documents/eneff/stretch-loop/`.
- It never merges, publishes, submits to a store or spends money.
- All apps share one live database. The loop tests database changes locally and asks before applying them there.
- It creates only test accounts and test purchases.

## Needed from Ethan

| When                 | What                                                                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before round 1       | Shared services work committed                                                                                                                                        |
| During round 1       | A RevenueCat project; approval to apply Stretch's database tables                                                                                                     |
| As early as possible | Apple and Google developer accounts with test products. Until then, trials, refunds and restores run against a stand-in store and stay on the "waiting on Ethan" list |
| Before the store     | Approval of the price, terms and privacy policy, and a check on a real phone                                                                                          |

## Benchmarks

The figures here were confirmed against the report's own text and are kept in `tooling/stretch-loop/BENCHMARKS.md`. Apps with a free plan have a median of $0.38 per install by day 60, so the $0.50 goal means doing better than most of them.

## What the scores can't show

Scores predict; customers decide. After launch, replace them with real numbers: trials started, trials converted, renewals, revenue per customer, and people returning on days 7 and 30. The brief's goals of 25% and 15% are ambitious, since [medians across all apps](https://uxcam.com/blog/mobile-app-retention-benchmarks.md) are near 8% and 4%.

## Left to the builder

Visual details within the brief's style, screen layouts, points and level numbers, the matching rules for challenges, data shapes, the record's file format, and how work is divided among builders.
