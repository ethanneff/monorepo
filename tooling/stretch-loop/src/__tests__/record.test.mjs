import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addGrades,
  closeRound,
  createState,
  endStep,
  markFixed,
  openRound,
  startStep,
  verify,
} from '../record.mjs';

const rubric = [
  { checks: ['O1'], name: 'Onboarding' },
  { checks: ['R1', 'R2'], name: 'Revenue' },
];
const pass = (id) => ({ evidence: 'shots/a.png', id, status: 'pass' });
const flaw = {
  check: 'R1',
  effort: 'S',
  evidence: 'shots/offer.png',
  harm: 'misleads',
  hits: 'most',
  ltv: 'high',
  place: 'Offer screen',
  problem: 'The monthly price is larger than the yearly total.',
  severity: 'hurts',
};
const grades = {
  onboarding: { checks: [pass('O1')], grader: 'g1', problems: [] },
  revenue: {
    checks: [{ ...pass('R1'), status: 'problem' }, pass('R2')],
    grader: 'g2',
    problems: [flaw],
  },
};
const closing = { notCovered: [], speed: 'Reuse the native build' };

const graded = () => {
  let state = openRound(createState(), { now: 0, rubric });
  state = addGrades(state, { reply: grades.onboarding, rubric });
  return addGrades(state, { reply: grades.revenue, rubric });
};
const verified = () =>
  verify(graded(), [{ by: 'v1', id: 'P001', verdict: 'open' }]);

test('a round records its grades, problems and scores', () => {
  const state = closeRound(verified(), { ...closing, now: 1, rubric });
  const [first] = state.rounds;
  assert.equal(state.current, null);
  assert.equal(first.kind, 'full');
  assert.deepEqual(first.scores, { Onboarding: 10, Revenue: 8 });
  assert.equal(first.open, 1);
});

test('a problem needs its evidence and known values', () => {
  const state = openRound(createState(), { now: 0, rubric });
  const add = (change) => () =>
    addGrades(state, {
      reply: { ...grades.revenue, problems: [{ ...flaw, ...change }] },
      rubric,
    });
  assert.throws(add({ evidence: '' }), /evidence/);
  assert.throws(add({ severity: 'big' }), /severity/);
  assert.throws(add({ harm: 'sad' }), /harm/);
  assert.throws(add({ check: 'X9' }), /X9/);
});

test('a passed check without evidence is refused', () => {
  const state = openRound(createState(), { now: 0, rubric });
  const reply = {
    ...grades.onboarding,
    checks: [{ evidence: ' ', id: 'O1', status: 'pass' }],
  };
  assert.throws(() => addGrades(state, { reply, rubric }), /O1.*evidence/);
});

test('a check marked as a problem must name one', () => {
  const state = openRound(createState(), { now: 0, rubric });
  const reply = { ...grades.revenue, problems: [] };
  assert.throws(() => addGrades(state, { reply, rubric }), /R1/);
});

test('a check the grader left out counts as missing', () => {
  let state = openRound(createState(), { now: 0, rubric });
  state = addGrades(state, { reply: grades.onboarding, rubric });
  state = addGrades(state, {
    reply: { checks: [pass('R1')], grader: 'g2', problems: [] },
    rubric,
  });
  state = closeRound(state, { ...closing, now: 1, rubric });
  assert.equal(state.rounds[0].scores.Revenue, 9);
});

test('graders cannot verify their own problems', () => {
  assert.throws(
    () => verify(graded(), [{ by: 'g2', id: 'P001', verdict: 'open' }]),
    /g2/,
  );
});

test('settling needs a reason, and more than polish needs the design or Ethan', () => {
  const settle = (change) => () =>
    verify(graded(), [{ by: 'v1', id: 'P001', verdict: 'settled', ...change }]);
  assert.throws(settle({}), /reason/);
  assert.throws(settle({ reason: 'Fine as it is' }), /design/);
  assert.doesNotThrow(settle({ decidedBy: 'design', reason: 'Spec: price' }));
});

test('false, duplicate and waiting verdicts need a reason', () => {
  for (const verdict of ['false', 'duplicate', 'waiting']) {
    assert.throws(
      () => verify(graded(), [{ by: 'v1', id: 'P001', verdict }]),
      /reason/,
    );
  }
});

test('a round cannot close with unverified problems or ungraded categories', () => {
  assert.throws(
    () => closeRound(graded(), { ...closing, now: 1, rubric }),
    /P001/,
  );
  const half = addGrades(openRound(createState(), { now: 0, rubric }), {
    reply: grades.onboarding,
    rubric,
  });
  assert.throws(
    () => closeRound(half, { ...closing, now: 1, rubric }),
    /Revenue/,
  );
});

test('a round cannot close without a speed change', () => {
  assert.throws(
    () => closeRound(verified(), { ...closing, now: 1, rubric, speed: '' }),
    /speed/,
  );
});

test('a partial round keeps other grades and regrades what was fixed', () => {
  let state = closeRound(verified(), { ...closing, now: 1, rubric });
  state = openRound(state, { now: 2, rubric });
  assert.equal(state.current.kind, 'partial');
  state = markFixed(state, ['P001']);
  assert.throws(
    () => closeRound(state, { ...closing, now: 3, rubric }),
    /Revenue/,
  );
  state = addGrades(state, {
    reply: { checks: [pass('R1'), pass('R2')], grader: 'g3', problems: [] },
    rubric,
  });
  state = closeRound(state, { ...closing, now: 3, rubric });
  assert.deepEqual(state.rounds[1].scores, { Onboarding: 10, Revenue: 10 });
  assert.deepEqual(state.rounds[1].fixed, ['P001']);
});

test('steps are timed, and running a step twice adds up', () => {
  let state = openRound(createState(), { now: 0, rubric });
  state = endStep(startStep(state, 'build', 1000), 'build', 4000);
  state = endStep(startStep(state, 'build', 5000), 'build', 6000);
  assert.deepEqual(state.current.steps, { build: 4000 });
  assert.throws(() => endStep(state, 'check', 7000), /check/);
});

test('a second round cannot open while one is open', () => {
  const state = openRound(createState(), { now: 0, rubric });
  assert.throws(() => openRound(state, { now: 1, rubric }), /open/);
});
