#!/usr/bin/env node
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { decide } from './decide.mjs';
import {
  addGrades,
  closeRound,
  createState,
  endStep,
  markFixed,
  openRound,
  scoredRounds,
  startStep,
  verify,
} from './record.mjs';
import { parseRubric } from './rubric.mjs';
import { scoreRound } from './score.mjs';
import { formatRanked, formatScorecard } from './scorecard.mjs';

const HELP = `stretch-loop <command>

  status               what is open, and what comes next
  open                 open the next round
  step start|end NAME  time a step: build, check, grade, verify, rank, speed
  fixed P001 P002      mark problems as fixed
  add FILE             add one grader's reply
  verify FILE          add verdicts on reported problems
  grade                scores so far in the open round
  rank [COUNT]         open problems, what to fix first at the top
  close FILE           close the round and write its scorecard
  resume               start the pause counts again, after Ethan says to go on

The record is private and lives outside the repo, in
~/Documents/eneff/stretch-loop, or in STRETCH_LOOP_DIR.`;

const directory =
  process.env.STRETCH_LOOP_DIR ??
  path.join(homedir(), 'Documents/eneff/stretch-loop');
const file = path.join(directory, 'state.json');
const rubric = parseRubric(
  readFileSync(new URL('../RUBRIC.md', import.meta.url), 'utf8'),
);

const readJson = (name) => JSON.parse(readFileSync(name, 'utf8'));

const load = () => {
  try {
    return readJson(file);
  } catch (error) {
    if (error.code === 'ENOENT') return createState();
    throw error;
  }
};

// Written beside the record and then moved, so a stop halfway cannot damage it.
const save = (state) => {
  mkdirSync(directory, { recursive: true });
  writeFileSync(`${file}.tmp`, `${JSON.stringify(state, null, 2)}\n`);
  renameSync(`${file}.tmp`, file);
};

const roundFolder = (number) =>
  path.join(directory, 'rounds', String(number).padStart(2, '0'));

const commands = {
  add: (state, [name]) => addGrades(state, { reply: readJson(name), rubric }),
  close: (state, [name]) => {
    const next = closeRound(state, {
      ...readJson(name),
      now: Date.now(),
      rubric,
    });
    const scorecard = formatScorecard(next, rubric);
    const folder = roundFolder(next.rounds.length);
    mkdirSync(folder, { recursive: true });
    writeFileSync(path.join(folder, 'scorecard.md'), scorecard);
    console.log(scorecard);
    return next;
  },
  fixed: (state, ids) => markFixed(state, ids),
  grade: (state) => {
    if (!state.current) throw new Error('No round is open.');
    const { checks, regraded } = state.current;
    console.table(scoreRound({ checks, problems: state.problems, rubric }));
    console.log(`Graded this round: ${regraded.join(', ') || 'none'}`);
  },
  open: (state) => {
    const next = openRound(state, { now: Date.now(), rubric });
    const folder = roundFolder(next.current.number);
    mkdirSync(path.join(folder, 'evidence'), { recursive: true });
    console.log(
      `Round ${next.current.number} (${next.current.kind}): ${folder}`,
    );
    return next;
  },
  rank: (state, [count]) => {
    console.log(formatRanked(state, count ? Number(count) : undefined));
  },
  resume: (state) => ({ ...state, resumedAfter: state.rounds.length }),
  status: (state) => {
    const { current } = state;
    if (current) {
      const running = Object.keys(current.started);
      console.log(
        [
          `Round ${current.number} (${current.kind}) is open.`,
          `Finished steps: ${Object.keys(current.steps).join(', ') || 'none'}.`,
          `Running: ${running.join(', ') || 'nothing'}.`,
          `Graded: ${current.regraded.join(', ') || 'none'}.`,
        ].join('\n'),
      );
      return;
    }
    const next = decide(scoredRounds(state, rubric), state);
    console.log(
      `Closed rounds: ${state.rounds.length}. Next: ${[next.action, next.kind ?? next.reason].filter(Boolean).join(', ')}.`,
    );
  },
  step: (state, [action, name]) => {
    const run = { end: endStep, start: startStep }[action];
    if (!run || !name) throw new Error('Use: step start|end NAME');
    return run(state, name, Date.now());
  },
  verify: (state, [name]) => verify(state, readJson(name)),
};

const [command, ...values] = process.argv.slice(2);
if (!Object.hasOwn(commands, command ?? '')) {
  console.log(HELP);
  process.exitCode = command === undefined || command === '--help' ? 0 : 1;
} else {
  try {
    const next = commands[command](load(), values);
    if (next) save(next);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
