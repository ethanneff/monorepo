# Best Day Yet backend plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A signed-in person's blocks, days and settings are backed up and come back the same on every phone.

**Architecture:** One table of records in the shared Supabase project. Each field of a record carries the time it was changed, and the newest wins. Phones write through `perfectday_push` and read through `perfectday_pull`, and `@shared/sync` runs both.

**Tech stack:** Postgres (Supabase), PGlite inside Jest, Supabase Edge Functions.

**Spec:** `docs/superpowers/specs/2027-01-01-perfectday-first-version-design.md`, part "Backend".

## Global constraints

- The live project also serves Oddquest. This plan only adds: no change to an existing table or database function.
- Nothing goes live from this plan. Applying the migration and deploying the functions needs Ethan's yes.
- The app's ID is `perfectday`. The name in emails is `Best Day Yet`.
- At most 500 records a push or a page, 32 KB a record.

## Review focus

1. Two phones tick different steps of one block while offline: both ticks stay.
2. An old change arrives late: it doesn't undo a newer one.
3. The same push is sent twice because its answer got lost: nothing changes, and no phone fetches it again.
4. A phone is behind by more than one page: it gets every record once.
5. Someone uses Oddquest too and deletes Best Day Yet: Oddquest keeps its rows and its login.

Task 1 tests all five.

## Task 1: Records

**Files:**

- Create: `shared/services/supabase/migrations/20270101000000_perfectday.sql`
- Test: `shared/services/supabase/__tests__/perfectday.test.ts`

**Produces:**

- `perfectday_push(records jsonb) returns void`, where `records` is `[{"id": "block:morning", "fields": {"name": {"at": 5, "value": "Morning"}}}]`
- `perfectday_pull(after_time timestamptz, after_id text)`, which returns `id`, `fields` and `saved_at`, oldest first

Rules the tests pin:

- A field changes only when the sent `at` is later than the saved one. On a tie the saved value stays, and a phone takes the account's.
- `saved_at` changes only when a field did, and always moves forward, even if the server's clock steps back.
- An ID is a lowercase word, a colon, and 1 to 100 characters. Every field is `{"at": whole number, "value": anything}`.
- Three phones that push and pull in any order end up the same as the account.
- Nobody reads another person's records, writes past the functions, or gets in without `has_app_access('perfectday')`.

- [ ] Write the tests, run `pnpm --filter @shared/services test perfectday`, and see them fail because the function doesn't exist
- [ ] Write the migration, and see them pass
- [ ] Commit

## Task 2: The app's name in the server functions

**Files:**

- Modify: `shared/services/supabase/functions/_shared/apps.ts`, `shared/services/supabase/functions/send-email/handler.ts`
- Test: `shared/services/supabase/functions/send-email/__tests__/handler.test.ts`, `shared/services/supabase/__tests__/perfectday.test.ts`

The sender's address is made from the app's name, so a name with spaces makes an address that email servers refuse.

- [ ] Test that `{ app: 'perfectday', template: 'welcome' }` is sent from `Best Day Yet <bestdayyet@apps.example.com>`, and that the app list equals the `apps` table. See both fail
- [ ] Add the app, and take the spaces out of the address. See them pass
- [ ] Commit

## Task 3: Hand over

- [ ] Describe record tables in `shared/services/README.md`
- [ ] Run all tests, lint, types and format for the repo
- [ ] Open a pull request. Ask Ethan before merging, and again before anything goes live
