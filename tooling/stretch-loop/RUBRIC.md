# Stretch rubric

Judge as the people who use it: busy adults who feel their weeks blur together, on a phone, often with one hand and one minute. Part 1 of the [design](../../docs/superpowers/specs/2026-12-27-stretch-loop-design.md) says what the app should do.

## Grading

Answer every check in your category with one status:

| Status    | Meaning                                                                        |
| --------- | ------------------------------------------------------------------------------ |
| `pass`    | You have proof that it holds. Name the picture, log, test, or file and line    |
| `problem` | It fails. Add at least one problem for it                                      |
| `missing` | You could not get proof                                                        |
| `waiting` | Only Ethan can unblock the proof, such as a store account. Say what he must do |

Proof is **W** walked on a device, **S** seen in a picture, **M** measured, or **C** read in the code. A check that lists more than one needs them all.

A **problem** says what is wrong, where, and what it does to the person. "Spacing feels off" is not a problem. "Later touches Start trial, so people tap the wrong one" is. Record one cause once, under the check it fits best.

| Severity | Meaning                                                       |
| -------- | ------------------------------------------------------------- |
| `stops`  | Someone cannot finish, read, or reach something               |
| `hurts`  | Many people are slowed, misled, or put off, or lose something |
| `flaw`   | People notice it, and carry on                                |
| `polish` | Only a careful look finds it                                  |

- `harm`: `stops`, `loses` (money, data, or a streak), `misleads`, `slows`, `looks`
- `hits`: `most`, `some`, or `few` of the people using the app
- `ltv`: how much fixing it would change revenue per customer: `high`, `some`, `none`
- `effort`: `S` one file, `M` a few files, `L` a new piece or a redesign

A trick that raises revenue is a `hurts` problem or worse, in whichever category finds it: a hidden price, a fake discount, a guilt message, a close button that is hard to find, or a paid streak repair.

## Onboarding

| Check | What must hold                                                                                                  | Proof |
| ----- | --------------------------------------------------------------------------------------------------------------- | ----- |
| O1    | The first screen says what Stretch does and why it is worth a minute, in one sentence                           | S     |
| O2    | Someone new finishes a first challenge and reflection within 3 minutes of opening the app                       | W M   |
| O3    | Every question changes something the person can later see, and each can be answered in one or two taps          | W C   |
| O4    | The offer comes after the first challenge, and closing it leads straight to a working free plan                 | W     |
| O5    | The app gives its reason before the phone asks to send notifications, and saying no still leads to a usable app | W     |
| O6    | Closing the app at any step and opening it again returns to that step with the answers kept                     | W     |
| O7    | Progress shows, and going back never loses an answer                                                            | W S   |
| O8    | No account is asked for, and someone returning can sign in from the first screen                                | W     |

## Habit loop

| Check | What must hold                                                                                                       | Proof |
| ----- | -------------------------------------------------------------------------------------------------------------------- | ----- |
| H1    | The reminder arrives at the chosen time, in words that change from day to day, and opens today's challenge           | W C   |
| H2    | From opening the app, today's challenge is in view at once, and finishing it takes under 4 taps plus any note        | W M   |
| H3    | Reflecting gives an immediate reward that shows what changed: points, level, meter, and the new memory               | W S   |
| H4    | Days 1, 2, 7, 14, and 30 each offer something the day before did not                                                 | W     |
| H5    | Two rest days a week keep the streak, and the app shows how many are left before one is needed                       | W C   |
| H6    | Coming back after a missed week feels like a welcome: the total is kept, nothing scolds, and there is one clear step | W S   |
| H7    | The weekly recap compares this week with the starting point in honest words, including when it did not improve       | W S   |
| H8    | Challenges adapt to what was finished, swapped, and rated, and the person can tell                                   | W C   |
| H9    | Reminders are never more than one a day, plus the one trial reminder                                                 | C     |

## Revenue

| Check | What must hold                                                                                                                        | Proof |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| R1    | Buying, cancelling the store's window, a failed payment, and restoring each end in the right state with a clear message               | W     |
| R2    | A used trial, a cancelled trial, an expired plan, and a refund each show the right offer and access, on the next launch at the latest | W C   |
| R3    | The offer shows the full price as the largest price, plan length, trial length, what happens after it, restore, terms, and privacy    | S     |
| R4    | The offer says what this person gets in their own terms, using their choices and first challenge, and the yearly plan's worth is true | S C   |
| R5    | Each paid feature gives a reason to pay in week one and a reason to stay in month six, and the free plan makes both visible           | W     |
| R6    | The offer appears only when the design says, and at most once a day unless someone taps a paid feature                                | W C   |
| R7    | The trial shows its value before it ends, and a reminder comes two days before                                                        | W C   |
| R8    | Price and trial length stand up against current benchmarks, each with its source                                                      | C     |
| R9    | The LTV model names the source of every assumption, and its expected case reaches both revenue goals in the design                    | M C   |
| R10   | Every step from install to renewal is tracked, including renewals while the app is closed, and the numbers can be read in one place   | C W   |
| R11   | The shared recap makes someone who has never heard of Stretch understand it, and names where to get it                                | S     |

## Ease of use

| Check | What must hold                                                                                  | Proof |
| ----- | ----------------------------------------------------------------------------------------------- | ----- |
| E1    | Every task in the round's list finishes without a wrong turn or a dead end                      | W     |
| E2    | Each screen has one main action, obvious within a second and in reach of a thumb                | S W   |
| E3    | Every tap shows a response at once, and a wait over a second says what is happening             | W     |
| E4    | Every screen has a way back in the same place, and the phone's own back gesture and button work | W     |
| E5    | Mistakes are easy to undo, and only losing data asks for confirmation                           | W C   |
| E6    | Errors say what happened and what to do, and keep what was typed                                | W     |
| E7    | Words are short and plain, and one thing has one name everywhere                                | S C   |
| E8    | Empty, one, many, very long, and first-day content all look intended                            | S     |
| E9    | The keyboard never covers the field or the button that comes next                               | W S   |

## Visual design

| Check | What must hold                                                                                               | Proof |
| ----- | ------------------------------------------------------------------------------------------------------------ | ----- |
| V1    | Squint at any screen: one thing leads, and it is what the screen is for                                      | S     |
| V2    | Every screen is clearly the same app, in light and in dark                                                   | S     |
| V3    | The look is warm and soft, with gradients and rings that suggest stretched time, and is not a stock template | S     |
| V4    | Colors, sizes, and spaces come from shared tokens, with no one-off values in screens                         | C M   |
| V5    | Each kind of text has one size and weight, and the steps between sizes are easy to see                       | S C   |
| V6    | What belongs together is closer than what does not, edges line up, and nothing touches or clips              | S     |
| V7    | The same job looks the same everywhere: buttons, cards, chosen marks, headers, and locks                     | S     |
| V8    | Motion explains a change, takes under 400 ms, and never flashes or jumps                                     | W     |
| V9    | It fits an iPhone SE, an iPhone 18 Pro, and a small Android phone without crowding or dead areas             | S     |

## Accessibility

| Check | What must hold                                                                                    | Proof |
| ----- | ------------------------------------------------------------------------------------------------- | ----- |
| A1    | Text contrast is at least 4.5:1, and 3:1 for large text, icons, and control edges, in both themes | M     |
| A2    | Everything tappable is at least 44 by 44 points on iPhone and 48 by 48 on Android                 | M     |
| A3    | Every control has a clear name, role, and state for a screen reader, in a sensible order          | M C   |
| A4    | At the largest text size every screen can still be read and used                                  | S W   |
| A5    | Reduced motion replaces movement with a fade or nothing                                           | W C   |
| A6    | Meaning never rests on color, sound, or vibration alone                                           | S C   |
| A7    | Changes such as a reward or an error are announced, and focus moves to a new window and back      | C W   |
| A8    | Challenges can be filtered for mobility and social comfort, and what is left is as good           | W C   |

## Challenge quality

Read every challenge, not a sample, when any changed since they were last read in full.

| Check | What must hold                                                                                            | Proof |
| ----- | --------------------------------------------------------------------------------------------------------- | ----- |
| C1    | None involves danger, breaking a law, trespassing, pressuring others, alcohol, drugs, or restricting food | C M   |
| C2    | Each is one clear action that a stranger could start without asking a question                            | C     |
| C3    | Each is new for most people: it would make a day stand out a month later                                  | C     |
| C4    | Category, comfort, duration, cost, and exclusion tags are all true                                        | C M   |
| C5    | There are 500, and no two are the same idea in other words                                                | M C   |
| C6    | The narrowest set of choices still has 90, and any two weeks in a row are varied                          | M     |
| C7    | Each works on an ordinary weekday, in any season and any US town, or is tagged when it does not           | C     |
| C8    | The words are curious and gentle, and never preachy or childish                                           | C     |
| C9    | Each journey builds from easy to bold, and its last day feels like an arrival                             | C     |

## Speed and reliability

| Check | What must hold                                                                                         | Proof |
| ----- | ------------------------------------------------------------------------------------------------------ | ----- |
| P1    | A release build shows today's challenge within 2 seconds of a cold start                               | M     |
| P2    | Scrolling and transitions stay smooth with a year of memories                                          | W M   |
| P3    | A full day works offline, including the first visit, and syncs later without loss or repeats           | W     |
| P4    | Closing the app at any moment loses nothing already typed or finished                                  | W     |
| P5    | A new day starts at local midnight, including across time zones, daylight saving, and a clock set back | M W   |
| P6    | Two phones on one account end up with the same data                                                    | W M   |
| P7    | No crash, warning, or unhandled error appears in the logs of any walk                                  | M     |
| P8    | Each outside service can fail or hang without blocking the app                                         | W C   |
| P9    | Updating from an older saved format keeps the person's data                                            | M     |

## Privacy and security

| Check | What must hold                                                                                                   | Proof |
| ----- | ---------------------------------------------------------------------------------------------------------------- | ----- |
| S1    | Notes, photos, and reflection text never reach analytics or error reports, proven by what was sent during a walk | M C   |
| S2    | One account can never read or change another's rows, proven by trying                                            | M     |
| S3    | The app and the repo hold no secret key                                                                          | M C   |
| S4    | Deleting an account removes everything from the server and the phone, and says that the subscription is separate | W M   |
| S5    | Signing out, then signing in as someone else, never shows the first person's data                                | W     |
| S6    | Turning usage statistics off stops them at once and stays off                                                    | W M   |
| S7    | The app asks only for permissions it uses, at the moment it uses them                                            | W C   |
| S8    | The export holds everything the person made, in a format they can open                                           | W     |
| S9    | The privacy policy and store labels match what is really sent                                                    | C M   |

## Code and tests

| Check | What must hold                                                                        | Proof |
| ----- | ------------------------------------------------------------------------------------- | ----- |
| T1    | Lint, types, tests, and format pass for the whole repo                                | M     |
| T2    | Rules, such as streaks and access, are plain functions apart from screens and vendors | C     |
| T3    | Tests fail when a rule is broken: break five on purpose and count how many are caught | M     |
| T4    | Every task in the round's list has an automated test for its main path                | C M   |
| T5    | Files have one job and clear names, and nothing is copied, unused, or left half done  | C M   |
| T6    | Screens use shared components and services, and no screen names a vendor              | C     |
| T7    | Legacy and MindLoop still pass after every change to shared packages                  | M     |
| T8    | The test menu, test data, and stand-in store are absent from a production build       | M     |
| T9    | A new developer can run the app from the README alone                                 | W     |

## Store readiness

| Check | What must hold                                                                                                  | Proof |
| ----- | --------------------------------------------------------------------------------------------------------------- | ----- |
| L1    | A release build works on iPhone and on Android                                                                  | M W   |
| L2    | The app meets Apple's review guidelines and Google Play's policies, checked one by one against the current text | C W   |
| L3    | The listing's name, subtitle, description, and keywords say what it does and promise nothing it cannot keep     | S C   |
| L4    | The screenshots show the real app and make its value clear in the first two                                     | S     |
| L5    | Terms and a privacy policy exist, are true, and open from the app and the listing                               | W C   |
| L6    | Icon and launch screen are finished, distinct at small sizes, and right in light and dark                       | S     |
| L7    | Age rating, data labels, and subscription details are written and match the app                                 | C     |
| L8    | Review notes tell a reviewer how to reach every paid feature                                                    | C     |
| L9    | No placeholder text, broken link, or test content is left                                                       | W C   |
