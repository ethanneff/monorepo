import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rank, scoreRound } from '../score.mjs';

const rubric = [
  { checks: ['O1', 'O2'], name: 'Onboarding' },
  { checks: ['R1'], name: 'Revenue' },
];
const passing = { O1: 'pass', O2: 'pass', R1: 'pass' };
const problem = (check, severity, rest = {}) => ({
  check,
  severity,
  status: 'open',
  ...rest,
});

test('a category with proof for every check and no problems scores 10', () => {
  const scores = scoreRound({ checks: passing, problems: [], rubric });
  assert.deepEqual(scores, { Onboarding: 10, Revenue: 10 });
});

test('each severity takes away its own points', () => {
  const score = (severity) =>
    scoreRound({
      checks: passing,
      problems: [problem('R1', severity)],
      rubric,
    }).Revenue;
  assert.deepEqual(
    ['stops', 'hurts', 'flaw', 'polish'].map((severity) => score(severity)),
    [5, 8, 9.25, 9.9],
  );
});

test('one flaw and two polish problems stay over 9, and two flaws do not', () => {
  const score = (...severities) =>
    scoreRound({
      checks: passing,
      problems: severities.map((severity) => problem('O1', severity)),
      rubric,
    }).Onboarding;
  assert.equal(score('flaw', 'polish', 'polish'), 9.05);
  assert.equal(score('flaw', 'flaw'), 8.5);
});

test('a check without evidence costs a point', () => {
  const scores = scoreRound({
    checks: { O1: 'pass', R1: 'missing' },
    problems: [],
    rubric,
  });
  assert.deepEqual(scores, { Onboarding: 9, Revenue: 9 });
});

test('waiting on Ethan costs nothing', () => {
  const scores = scoreRound({
    checks: { ...passing, R1: 'waiting' },
    problems: [problem('R1', 'stops', { status: 'waiting' })],
    rubric,
  });
  assert.equal(scores.Revenue, 10);
});

test('only open problems count, and a score never goes below 0', () => {
  const closed = ['false', 'duplicate', 'fixed', 'settled'].map((status) =>
    problem('O1', 'stops', { status }),
  );
  const scores = scoreRound({
    checks: passing,
    problems: [
      ...closed,
      problem('R1', 'stops'),
      problem('R1', 'stops'),
      problem('R1', 'stops'),
    ],
    rubric,
  });
  assert.deepEqual(scores, { Onboarding: 10, Revenue: 0 });
});

test('a round graded before a check existed is not marked down for it', () => {
  const scores = scoreRound({
    checks: { O1: 'pass', R1: 'pass' },
    known: ['O1', 'R1'],
    problems: [],
    rubric,
  });
  assert.equal(scores.Onboarding, 10);
});

test('ranks by harm, then effect on LTV, then reach, then effort', () => {
  const base = { effort: 'M', harm: 'slows', hits: 'some', ltv: 'none' };
  const list = [
    { ...base, id: 'P1' },
    { ...base, effort: 'S', id: 'P2' },
    { ...base, hits: 'most', id: 'P3' },
    { ...base, id: 'P4', ltv: 'high' },
    { ...base, harm: 'stops', hits: 'few', id: 'P5' },
    { ...base, harm: 'loses', id: 'P6' },
    { ...base, harm: 'stops', id: 'P7', status: 'fixed' },
  ].map((item) => ({ status: 'open', ...item }));
  assert.deepEqual(
    rank(list).map(({ id }) => id),
    ['P5', 'P6', 'P4', 'P3', 'P2', 'P1'],
  );
});
