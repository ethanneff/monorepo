---
name: stretch-loop
description: Build, grade, and improve loop for Oddquest, which the code calls Stretch. Use when starting, resuming, or closing a Stretch round, or when Ethan asks for its scores or what to fix next.
---

# Stretch loop

Stretch is the code name of **Oddquest**, which is what people see.

You are the **lead**. Agents build, walk, grade, and verify; you run the round and keep the record. Everything worth keeping goes in the record, so the loop survives losing your context.

- **Design:** `docs/superpowers/specs/2026-12-27-stretch-loop-design.md`. Part 1 is the app.
- **Rubric:** `tooling/stretch-loop/RUBRIC.md`. Benchmarks sit beside it.
- **Record:** `node tooling/stretch-loop/src/cli.mjs`; `--help` lists the commands. It keeps scores, problems, and evidence in `~/Documents/eneff/stretch-loop/`. The repo is public, so scores, open problems, and the LTV model stay there.

Run `status` first. If a round is open, continue it at the first unfinished step. If the answer is `pause` or `done`, go to [Stop](#stop).

Use Node 24 (`nvm use 24`). Start every agent fresh, give it only its brief, and wrap each step in `step start NAME` and `step end NAME`.

## Quick round

**The default. It takes at most 20 minutes, and Ethan starts each one.** Note the start time first, and at 20 minutes end with what is finished. Use the [fast full review](#fast-full-review) only when Ethan asks for a full review, such as before launch.

| Minutes  | Do                                                                                                                                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0 to 3   | `open`, mark last round's fixes `fixed`, build with `build-walk.sh`, and picture about 15 screens with `shoot.py --only`, on an iPhone SE, a larger iPhone, and a small Android phone at the same time |
| 3 to 8   | Grade with four agents at once, each with `quick-grade.md` and a deadline: onboarding, habit, and revenue; ease, visual, and accessibility; speed, privacy, and code; challenges and store             |
| 8 to 9   | Check each reported problem yourself in the code or the picture, then `add` and `verify`                                                                                                               |
| 9 to 14  | Fix the top of `rank`, small ones first, with tests, and build again                                                                                                                                   |
| 14 to 17 | Send each fix back to the grader who found the problem, who tries to show that it is not fixed. Only what they confirm becomes `fixed`. The rest stays open                                            |
| 17 to 20 | `close`, lint, test, commit, push, and send Ethan the scores. Then wait for him                                                                                                                        |

Quick scores are rough: most checks rest on code and tests, not on a walk. Say so with the scores. Only a full round can confirm that a category is over 9.

## Fast full review

**When Ethan asks for a full review. About 20 minutes for the review, then 15 per batch of fixes.** The briefs are in the record's `tools/`: `full-grade.md`, `recheck.md`, `last-check.md`, `builder-guide.md`, and `walk-guide.md`.

1. **Everything at once, with deadlines.** Build once. Three walkers share the eight tasks on three small iPhones, `shoot.py` pictures half of the screens on each of two more, and one grader per category starts with the code at minute 0. Walks end at minute 13, grades at minute 20.
2. **Record the scores before you fix anything.** Check each problem yourself, and mark what two graders both found as a duplicate.
3. **Fix in groups that share no file,** with your decisions in each brief. The lead alone commits, and builds only once nobody edits.
4. **Send the fixes to the graders who found the problems.** They keep what they know, so it takes them minutes. Look at Android, dark, and the largest text in this pass, with one walker on Android and one who tries to break the fixes.
5. **Measure start time last,** when the Mac is quiet.

Before the agents start, picture one screen with each command you are about to run: after a changed word or name, `screens.json` and `shoot.py` wait for the old one. A simulator made minutes ago can refuse every reminder until it restarts.

A test link that opens Today hides pages that open by themselves, such as the end of a plan. Go to another tab first, then tap Today.

## The round

### 1. Build

`open` the round. In round 1, build `docs/superpowers/plans/2026-12-27-stretch-round-1.md`. In later rounds, take the top of `rank`: everything that stops, loses, or misleads people, then as much of the rest as fits in one batch of 10 to 30 problems.

Group the problems by the files they touch, and give each group to one builder. Builders running at the same time never share a file. Builder brief: the problems, the design section, `AGENTS.md`, and "write a failing test first, then fix the cause; reply with the commit and what you could not fix".

Done when every group is committed and `CI=true pnpm turbo lint test --parallel` and `CI=true pnpm format` pass. Then run `fixed` with the problems that were fixed.

### 2. Check

Build the app once and reuse it unless native code changed. Checkers walk the tasks on an iPhone SE, an iPhone 18 Pro, and a small Android phone, one checker per device. Each opens its device with `device_open` and saves pictures and logs in the round's `evidence` folder, named `<task>-<step>-<device>-<light|dark|large>`.

**Tasks:**

1. First visit to first challenge
2. An ordinary day
3. Coming back after a missed week
4. Start a trial, cancel it, and lapse
5. Buy, delete the app, and restore
6. Sign in on a second phone
7. A full day offline
8. Delete the account

A partial round walks the tasks its changes can reach. A full or confirming round walks all eight in light, dark, and the largest text.

Done when every task has evidence or a written reason it could not be walked.

### 3. Grade

A full or confirming round grades all 11 categories. A partial round grades each category that had a fix, plus any other the changes could have made worse; when unsure, include it.

Start one grader per category, all at once. The brief holds the rubric's Grading section and that category, Part 1 of the design, the evidence folder, the app's path, the settled problems, and the reply format below. Leave out earlier scores, open problems, the target, and what changed: each of these pulls a grade toward the answer. Graders read and walk but never edit.

```json
{
  "grader": "round-3-revenue",
  "checks": [
    { "id": "R1", "status": "pass", "evidence": "evidence/buy-3-se-light.png" }
  ],
  "problems": [
    {
      "check": "R3",
      "severity": "hurts",
      "harm": "misleads",
      "hits": "most",
      "ltv": "high",
      "effort": "S",
      "place": "Offer screen",
      "problem": "what is wrong and what it does to the person",
      "evidence": "evidence/offer-1-se-light.png"
    }
  ]
}
```

`add` each reply. Done when `grade` lists every category this round needs.

### 4. Verify

Give the reported problems to verifiers who graded nothing this round, with the evidence and the open problems in the same categories. Each tries to disprove the problem, then replies with a verdict:

```json
[{ "id": "P012", "by": "round-3-verifier-1", "verdict": "open", "reason": "" }]
```

- `false`: the evidence does not show it. Say why.
- `duplicate`: the same cause is already recorded. Name it.
- `settled`: true, but right to leave. Only polish, or what the design or Ethan chose, with `"decidedBy": "design"` or `"ethan"`.
- `waiting`: only Ethan can unblock it. Say what he must do.
- `open`: everything else. Change `severity` here, with a reason, when it is wrong.

Done when `close` would find nothing unverified.

### 5. Speed up

Look at the time per step and pick the slowest. Make one change that shortens it for the next round and leaves every check, task, and piece of evidence in place. If last round's change did not shorten its step, undo it. Write a lasting change into this file or the tool.

### 6. Close

```json
{
  "speed": "what changed, and what last round's change did",
  "notCovered": ["A real phone"]
}
```

`close` writes the scorecard. Then commit, push, and update the draft PR's Before / After pictures. Send Ethan the scorecard's first line, what improved, what comes next, and anything he needs to do. Continue with the next round.

## Changing the rubric

Add or tighten checks when Ethan or a real user finds something the graders missed. Add the general form of the miss, not the single case. Scores are worked out again from the record, so earlier rounds stay comparable. Never remove a check or lower a severity's points.

## Limits

Ask Ethan first before you apply a database change to the shared Supabase project, merge, publish an update, submit to a store, or spend money. Use test accounts and test purchases.

Shared packages serve Legacy and MindLoop too, so run the whole repo's checks after changing one.

## Stop

- **`pause`:** tell Ethan the reason, the lowest categories, what was tried, and your recommendation. Run `resume` when he says to go on.
- **`done`:** report the final scores, everything still waiting on him, and what was not covered. Say that the scores are a forecast until real people use the app.
