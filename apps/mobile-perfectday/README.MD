# Best Day Yet

A checklist app for building a good day, one small block at a time. A little sun needs something when a block is due, and finishing the checklist takes care of it. The code name is `perfectday` and never changes.

- What it does and why: [design](../../docs/superpowers/specs/2027-01-01-perfectday-first-version-design.md)
- How it was built: [plan](../../docs/superpowers/plans/2027-01-02-perfectday-app.md)

## Run it

1. `pnpm install` in the repo root, with Node 24.
2. Copy `.env.example` to `.env.local` and fill it in. Without it the app works, but has no sign-in.
3. `pnpm build:mobile`, then `pnpm dev:ios` or `pnpm dev:android`.

## Where things are

| Folder            | What is in it                                                           |
| ----------------- | ----------------------------------------------------------------------- |
| `src/library`     | Ready-made blocks and steps, each with a why, a grade and a source      |
| `src/rules`       | What is due, done days, levels, moods, misses, reviews. Plain functions |
| `src/store`       | What the phone saves, and every way to change it                        |
| `src/data`        | The backup: rows for the database, sync, signing in and out, deleting   |
| `src/reminders`   | Planned notifications                                                   |
| `src/pet`         | The little sun, drawn in code                                           |
| `src/progress`    | The calendar, a past day, and how often each step was done              |
| `src/plus`        | What is paid: the offer, buying, and what happens when it ends          |
| the other folders | Screens, and `src/ui` for what they share                               |

## Rules to keep

- Save only what someone did or chose. Count the rest in `src/rules`.
- Change rows only through the actions in `src/store`. They give each change a later time, which the backup relies on.
- A day ends at 3 am. Use `getAppDay`, not the calendar day.
- What people write never goes into a notification, a log or an error.
- A new ready-made step needs a why, a grade, and a source unless it is comfort. A test checks it. The grade never says more than the source does.
- At most one new step a week, and three blocks being learned.

## Try a certain day

A development build opens links that make up a person:

- `perfectday://test?days=12&hour=8` did every block for 12 days, and it is 8 in the morning
- `&skip=6` left out the last six days
- `&night=3` added Night bathroom on the third day, and `&weak=1` never flosses
- `&day=2027-01-17` says which day it is
- `&plus=trial`, `plus`, `lifetime`, `ended` or `offline` says what the made-up store knows
- `perfectday://test?new=1&hour=8` is someone new

Builds for the stores leave all of this out.
