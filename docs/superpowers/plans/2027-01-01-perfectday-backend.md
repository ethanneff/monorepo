# Best Day Yet backend plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A signed-in person's blocks, days and settings are backed up and come back the same on every phone.

**Architecture:** Six normalized tables in the shared Supabase project. Each row carries the time it was changed, and the newest wins. Phones write through `perfectday_push` and read through `perfectday_pull`, and `@shared/sync` runs both.

**Tech stack:** Postgres (Supabase), PGlite inside Jest, Supabase Edge Functions.

**Spec:** `docs/superpowers/specs/2027-01-01-perfectday-first-version-design.md`, part "Backend".

## Global constraints

- The live project also serves Oddquest. This plan only adds: no change to an existing table or database function.
- Nothing goes live from this plan. Applying the migration and deploying the functions needs Ethan's yes.
- The app's ID is `perfectday`. The name in emails is `Best Day Yet`.
- At most 500 rows a push. A page holds whole pushes, until there are 500 rows.

## Review focus

1. Two phones tick different steps of one block while offline: both ticks stay.
2. An old change arrives late: it doesn't undo a newer one.
3. The same push is sent twice because its answer got lost: nothing changes, and no phone fetches it again.
4. A phone is behind by more than one page: it gets every row once, and no step before its block.
5. Someone uses Oddquest too and deletes Best Day Yet: Oddquest keeps its rows and its login.

Task 1 tests all five.

## Task 1: Tables and sync

**Files:**

- Create: `shared/services/supabase/migrations/20270101000000_perfectday.sql`
- Test: `shared/services/supabase/__tests__/perfectday.test.ts`

**Produces:**

- The six tables in the spec
- `perfectday_push(changes jsonb) returns void`, where `changes` has rows by table: `{"blocks": [...], "steps": [...], "ticks": [...]}`, and also `profiles`, `reviews` and `review_choices`
- `perfectday_pull(after_revision bigint) returns jsonb`: the same six lists, `revision` to ask from next, and `is_last`

Rules the tests pin:

- A row changes only when the sent `updated_at` is later than the saved one. On a tie the saved row stays, and a phone takes the account's.
- A push gives one number, its revision, to each row it changed. A row that stayed the same keeps its old one.
- Three phones that push and pull in any order end up the same as the account.
- The database refuses unknown tables and states, children without a parent, texts that are too long, and a removed block that still says something. A refused push saves nothing.
- Nobody reads another person's rows, writes past the functions, or gets in without `has_app_access('perfectday')`.

- [x] Write the tests, run `pnpm --filter @shared/services test perfectday`, and see them fail because the function doesn't exist
- [x] Write the migration, and see them pass
- [x] Commit

## Task 2: The app's name in the server functions

**Files:**

- Modify: `shared/services/supabase/functions/_shared/apps.ts`, `shared/services/supabase/functions/send-email/handler.ts`
- Test: `shared/services/supabase/functions/send-email/__tests__/handler.test.ts`, `shared/services/supabase/__tests__/perfectday.test.ts`

The sender's address is made from the app's name, so a name with spaces makes an address that email servers refuse.

- [x] Test that `{ app: 'perfectday', template: 'welcome' }` is sent from `Best Day Yet <bestdayyet@apps.example.com>`, and that the app list equals the `apps` table. See both fail
- [x] Add the app, and take the spaces out of the address. See them pass
- [x] Commit

## Task 3: Hand over

- [x] Describe the tables in `shared/services/README.md`
- [x] Run all tests, lint, types and format for the repo
- [ ] Open a pull request. Ask Ethan before merging, and again before anything goes live
