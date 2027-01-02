# Best Day Yet: first phone version

Best Day Yet is a checklist app for building a good day, one small block at a time. A pet needs something when a block is due, and finishing the checklist takes care of it. This document covers the first version, for Ethan's phone. The code name is `perfectday` and never changes.

Status: approved by Ethan on January 1, 2027, with one change: the backend is part of this version. Lines marked _(call)_ were the builder's choices.

## Why

People know what they want to do each day and still skip it. Long lists make it worse: they look complete on paper and never get run. The app starts with two steps and adds to them only when they stick, until someone runs a full day of best practices with their own steps mixed in.

## Goals

- The first visit ends with one finished checklist, in under three minutes.
- A person builds from two steps to two full blocks without being asked for more than one change a week.
- Every step we write says why it is there, how strong the evidence is, and where that comes from.
- Coming back after a miss takes one step.

**Passes if** Ethan finishes at least one block on 14 of 21 days.

## Not in this version

- The other 17 ready-made blocks
- Payments, free plan limits, store pages
- Analytics and crash reports _(call)_
- Step timers, widgets, sharing, sound
- A percentage score for the day _(call)_. Reviews of other habit apps complain about it, and "3 of 5 blocks" says enough.

## What would make it a failure

- It shows someone how much they are _not_ doing: the full list, a count of waiting blocks, or a broken streak.
- The pet becomes a second chore, or makes someone feel guilty.
- Ticking takes longer than the steps.

---

## How it works

### Words

- **Block:** a short checklist that starts at one moment of the day, such as "Night bathroom".
- **Step:** one thing to tick. It is either in use or **waiting** to join.
- **Core step:** a step that has to be done for the block to count. Each block has one to three.
- **Done day:** a day on which all core steps of a block were ticked. Extra steps are a bonus and never needed.

### The ready-made blocks

**Morning** starts when your feet touch the floor.

| Order | Step              | From day 1 | Core | Why                                                                             | Evidence                                                                                                          |
| ----- | ----------------- | ---------- | ---- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 1     | Open the curtains | Yes        | Yes  | People who get morning sun sleep earlier and a little better. A link, not proof | [Good](https://pubmed.ncbi.nlm.nih.gov/41053799/)                                                                 |
| 2     | Drink water       | Yes        | Yes  | An easy first win, if you're thirsty                                            | Comfort                                                                                                           |
| 3     | Brush your teeth  | Waiting    | No   | Fluoride protects your teeth from decay                                         | [Strong](https://www.ada.org/resources/ada-library/oral-health-topics/home-care)                                  |
| 4     | Wash your face    | Waiting    | No   | It clears away the night's sweat and oil                                        | [Good](https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101)                           |
| 5     | Put on sunscreen  | Waiting    | No   | It protects against sunburn and skin cancer. It goes on last                    | [Strong](https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-apply-sunscreen) |

**Night bathroom** starts when the kitchen is closed.

| Order | Step             | From day 1 | Core | Why                                                                              | Evidence                                                                                             |
| ----- | ---------------- | ---------- | ---- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1     | Brush your teeth | Yes        | Yes  | Fluoride protects your teeth from decay. Spit, but don't rinse                   | [Strong](https://www.ada.org/resources/ada-library/oral-health-topics/home-care)                     |
| 2     | Floss            | Yes        | Yes  | It clears plaque the brush can't reach. After brushing, people kept it up better | [Good](https://pubmed.ncbi.nlm.nih.gov/22989272/)                                                    |
| 3     | Wash your face   | Waiting    | No   | It takes off the day's sunscreen and dirt                                        | [Good](https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101)              |
| 4     | Moisturize       | Waiting    | No   | It holds water in the skin, so it goes on after washing                          | [Good](https://www.aad.org/public/everyday-care/skin-care-basics/care/apply-skin-care-certain-order) |

### Building up

1. **Day 1:** Morning, with two steps. "Choose another routine" offers Night bathroom or a block of one's own.
2. **A new step** joins through the weekly review, one a week at most, in the order above.
3. **"I do this"** on a waiting step adds it right away, at any time. It isn't a new habit.
4. **The next block** is offered when the newest block has 10 done days in its last 14. "Not yet" asks again a week later _(call)_.
5. **At most three blocks are being learned at once.** A block is learned once it has 10 done days in 14, and stays learned.
6. **Your own steps and blocks.** A person can add a step to any block, or make a block: a name, when it starts, and one or two steps. The first two steps are core. An own block follows rules 4 and 5 like ours. An own step joins right away and uses that week's new step; once it is used, the next one waits for a review _(call)_. They can write their own why, or leave it empty.

Steps and blocks can be renamed, reordered, paused or removed at any time. Removing never changes past days.

### The pet

Sunling is a small sun, named by the person ("Sunny" to start).

- **Needs:** it only asks for the block that is due now. Morning is water and Night bathroom is a wash. An own block is play.
- **Moods:** needs you, calm once the first step is ticked, happy when the block is done, sad after a day with no done block. One ticked step ends the sad mood.
- **Levels:** counted from done days across all blocks, so they can't drop. Levels 2 to 9 come at 3, 10, 25, 50, 90, 150, 220 and 300 _(call)_. Each one adds petals to the mane.
- It never gets ill, leaves, or says it missed you.
- With "reduce motion" on, it is a still picture. In settings it can be turned off, which leaves plain checklists.

### After a miss

A day is missed when none of its blocks were done. Each week has two free skips, used automatically _(call)_. A skipped day shows as skipped, and the pet isn't sad.

After a miss, Today opens on "One step is enough" with the easiest core step, and a smaller button for the whole block. The screen shows what stayed: the level, done days in the last 14, and skips left.

### The weekly review

It is ready on Sunday evening and waits until Wednesday. The first one comes after at least five days of use _(call)_.

1. **The whole day:** blocks that run well, and up to three that need a look. A block needs a look when it was done on fewer than five of its seven days, or when one step was skipped on four or more days the block was started.
2. **One block:** ticks per step, the step where the person stops, and their own why with "Still true?". They pick one change or keep it as it is.

It offers up to three changes, chosen in this order:

| What happened                     | What it offers                                                                    |
| --------------------------------- | --------------------------------------------------------------------------------- |
| The block runs well               | Add the next waiting step                                                         |
| The person stops at the same step | Start 30 minutes earlier, put that step first, or take it out                     |
| The block was often not started   | Start 30 minutes earlier, or only its core steps. The others can join again later |

A block without a reminder is offered one at its usual time, in place of an earlier start. A week in which nothing was ticked gets no review.

Across all blocks, one change that adds something is allowed each week, and a new block counts as one. Changes that make a block smaller are always allowed.

### Reminders

One for each block, at a time the person picks, worded as the pet's need: "Sunny is thirsty". It doesn't come if the block is already done. The app asks for permission after the first finished checklist and says why first. There are no other notifications.

## Screens

The approved drawings are on a private canvas. Their numbers are examples.

| Screen             | What it does                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------- |
| First visit        | Name the pet, see the two first steps, start                                              |
| Today              | The pet's need and the block that is due, one tap per step                                |
| Long block         | From six steps in use: the current step with its why, and "I did all of them"             |
| Done               | The mood, progress to the next level, first week beside this week                         |
| After a miss       | One step to come back                                                                     |
| My day             | All blocks in order, with what opens next                                                 |
| Next block         | Ready-made blocks left, and "Make my own block"                                           |
| A ready-made block | Steps to start with, steps that join later, "I do this", "Add my own step"                |
| Edit               | Add, rename, reorder or remove steps, and set the start time                              |
| Review             | The whole day, then one block at a time                                                   |
| You                | The pet's name and switch, reminders, past reviews, sign in and backup, delete everything |

"Next block" shows only blocks that exist, so this version shows one ready-made block, not the three in the drawing.

On short blocks, a button beside each step shows its why. Tapping the step ticks it. Every text has a contrast of at least 4.5 to 1, every button is at least 44 points high, and every screen works with a screen reader and the largest text size. The app supports iPhone and Android phones, in English, in light colors only _(call)_.

## Approaches

| Way                                                           | Good                                           | Bad                                                                   |
| ------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------- |
| **A new app that uses the shared packages (chosen by Ethan)** | One fix helps both apps, each app stays simple | General parts of Oddquest have to move first                          |
| Copy Oddquest and change it                                   | Fastest start                                  | Every later fix is made twice, and challenge code has to be taken out |
| A second mode inside Oddquest                                 | No second store page                           | Two ideas in one app confuse people                                   |

## How it is built

- `apps/mobile-perfectday`, set up like `apps/mobile-stretch`: Expo, React Navigation, Zustand, `@shared/components`, `@shared/time`, `@shared/storage`.
- App ID `com.eneff.bestdayyet` _(call)_. It can change until the first store upload.
- **Saved:** blocks (name, start, reminder time, steps with their state and order, own why), one record for each block and day (steps ticked, and which steps were in use that day), skips, reviews, and settings.
- **Calculated, never saved:** done days, level, mood, what is due, what needs a look. Each is a plain function of the saved data and the time, tested without a screen.
- **A day ends at 3 am** _(call)_, so Night bathroom after midnight counts for the evening before. `@shared/time` ends days at midnight, so the app passes it a time three hours earlier.
- **The library** is a data file. A test fails if a ready-made step has no why, no evidence grade, or a Strong or Good grade without a source.
- **The pet** is drawn in code from the generator made for the designs, with a level and a mood as input.
- Reminders, page layouts and settings rows that Oddquest already has move to `shared/` in their own pull requests when this app needs them. Oddquest must behave the same after each one.

What people write in their blocks can be private. It never goes into a log, a notification or an error report. Only the person's own backup holds it, and only if they sign in.

### Backend

The phone works without an account and without a connection. Someone who signs in with a code by email gets a backup that follows them to another phone.

- **The same Supabase project, login and sync engine as Oddquest.** The new app joins as `perfectday` in `app_access`, so leaving it deletes its rows and nothing else.
- **Normalized tables** in the same Postgres database. Each fact is in one place, and the database checks types, lengths, allowed values and links between rows.
- **Nothing that can be counted is saved:** done days, levels, free skips, the pet's mood and what needs a look all come from the ticks.
- **The newest change of a row wins.** Every tick is a row of its own, so two phones that tick different steps of one block keep both ticks. If two phones change the same block while offline, the later change replaces the whole block. On a tie, the account's row stays.
- **Two functions:** `perfectday_push` saves changed rows, parents before children, and `perfectday_pull` gives what changed since the last look. Nobody can write to the tables any other way.
- **Removing** a block or step empties everything the person wrote in it. Its ID and ticks stay, so past days don't change.

| Table                       | One row is                                                                     |
| --------------------------- | ------------------------------------------------------------------------------ |
| `perfectday_profiles`       | A person: the pet's name, whether it is shown, when to offer a new block again |
| `perfectday_blocks`         | A block: name, start, why, reminder, order, state                              |
| `perfectday_steps`          | A step of a block: name, why, order, core or not, state                        |
| `perfectday_ticks`          | A step on a day its block was started: ticked or not, core that day or not     |
| `perfectday_reviews`        | A week someone reviewed                                                        |
| `perfectday_review_choices` | What they picked for one block in that review                                  |

| Way                                           | Good                                                         | Bad                                               |
| --------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------- |
| **Normalized tables (chosen by Ethan)**       | The database refuses wrong data, and questions are plain SQL | A new kind of data needs a migration              |
| One table of records, with the fields as JSON | No migrations while the app changes                          | The database can't check or explain what is in it |
| A copy of the whole state as one file         | Least work                                                   | Two phones overwrite each other                   |

Shared links between people come later.

## Checks

- Tests for every rule in this document, including daylight saving, a changed time zone, and a clock set back.
- A simulated person for 60 days at three levels of effort: the app never adds more than one thing a week, and no level ever drops.
- The full first visit, a miss, a review and a new block, each run on an iPhone and an Android emulator.
- Update over an older version without losing data.

## Left to the builder

File layout, animation details, exact spacing, and texts that follow the tone of the drawings.

## Later

The other blocks, a plain-checklist group to compare the pet against, then payments and the stores.
