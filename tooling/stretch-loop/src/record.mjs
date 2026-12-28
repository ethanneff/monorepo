import { decide } from './decide.mjs';
import { categoryOf } from './rubric.mjs';
import { isOpen, ORDER, POINTS, scoreRound } from './score.mjs';

const VERDICTS = ['open', 'false', 'duplicate', 'settled', 'waiting'];
const CHECKS = ['pass', 'problem', 'missing', 'waiting'];
const TEXT = ['place', 'problem', 'evidence'];

const ensure = (condition, message) => {
  if (!condition) throw new Error(message);
};
const hasText = (value) => typeof value === 'string' && value.trim() !== '';
const oneOf = (values, value, label) => {
  ensure(
    values.includes(value),
    `${label} must be one of: ${values.join(', ')}. Got: ${value}`,
  );
};
const getCurrent = ({ current }) => {
  ensure(current, 'No round is open.');
  return current;
};
const allChecks = (rubric) => rubric.flatMap(({ checks }) => checks);

export const createState = () => ({
  current: null,
  problems: [],
  resumedAfter: 0,
  rounds: [],
});

/** Earlier rounds are scored again each time, so every score uses today's points. */
export const scoredRounds = ({ rounds }, rubric) =>
  rounds.map((round) => ({
    ...round,
    scores: scoreRound({ ...round, rubric }),
  }));

export const openRound = (state, { now, rubric }) => {
  ensure(!state.current, `Round ${state.current?.number} is still open.`);
  const next = decide(scoredRounds(state, rubric), state);
  ensure(
    next.action === 'round',
    `The loop is stopped: ${next.reason ?? next.action}.`,
  );
  const last = state.rounds.at(-1);
  return {
    ...state,
    current: {
      checks: next.kind === 'partial' ? { ...last.checks } : {},
      kind: next.kind,
      number: state.rounds.length + 1,
      openedAt: now,
      regraded: [],
      started: {},
      steps: {},
    },
  };
};

const validateProblem = (problem, rubric) => {
  ensure(
    categoryOf(rubric, problem.check),
    `Unknown check in a problem: ${problem.check}`,
  );
  oneOf(Object.keys(POINTS), problem.severity, 'severity');
  for (const [key, values] of Object.entries(ORDER)) {
    oneOf(values, problem[key], key);
  }
  for (const key of TEXT) {
    ensure(hasText(problem[key]), `A ${problem.check} problem needs ${key}.`);
  }
};

/** Adds one grader's reply. It replaces the earlier checks of its categories. */
export const addGrades = (state, { reply, rubric }) => {
  const current = getCurrent(state);
  ensure(hasText(reply.grader), 'A reply needs the grader.');
  ensure(reply.checks.length > 0, 'A reply needs checks.');
  for (const problem of reply.problems) validateProblem(problem, rubric);

  const statuses = {};
  for (const { evidence, id, status } of reply.checks) {
    ensure(categoryOf(rubric, id), `Unknown check: ${id}`);
    oneOf(CHECKS, status, `${id} status`);
    ensure(
      status === 'missing' || hasText(evidence),
      `${id} needs evidence, or the reason it is waiting.`,
    );
    ensure(
      status !== 'problem' || reply.problems.some(({ check }) => check === id),
      `${id} is marked as a problem, but no problem names it.`,
    );
    statuses[id] = status;
  }

  const names = [
    ...new Set(Object.keys(statuses).map((id) => categoryOf(rubric, id))),
  ];
  for (const { check } of reply.problems) {
    ensure(
      statuses[check],
      `The reply has a ${check} problem but not the check.`,
    );
  }
  const fresh = Object.fromEntries(
    rubric
      .filter(({ name }) => names.includes(name))
      .flatMap(({ checks }) => checks)
      .map((id) => [id, statuses[id] ?? 'missing']),
  );
  const added = reply.problems.map((problem, index) => ({
    ...problem,
    foundIn: current.number,
    grader: reply.grader,
    id: `P${String(state.problems.length + index + 1).padStart(3, '0')}`,
    status: 'reported',
  }));
  return {
    ...state,
    current: {
      ...current,
      checks: { ...current.checks, ...fresh },
      regraded: [...new Set([...current.regraded, ...names])],
    },
    problems: [...state.problems, ...added],
  };
};

const updateProblems = (state, ids, update) => {
  for (const id of ids) {
    ensure(
      state.problems.some((problem) => problem.id === id),
      `Unknown problem: ${id}`,
    );
  }
  return {
    ...state,
    problems: state.problems.map((problem) =>
      ids.includes(problem.id) ? update(problem) : problem,
    ),
  };
};

const applyVerdict = (problem, verdict) => {
  const { by, decidedBy, reason, severity = problem.severity } = verdict;
  const { id } = problem;
  oneOf(VERDICTS, verdict.verdict, `${id} verdict`);
  oneOf(Object.keys(POINTS), severity, `${id} severity`);
  ensure(hasText(by), `${id} needs who verified it.`);
  ensure(by !== problem.grader, `${by} graded ${id}, so cannot verify it.`);
  ensure(
    verdict.verdict === 'open' || hasText(reason),
    `${id} needs a reason to be ${verdict.verdict}.`,
  );
  ensure(
    severity === problem.severity || hasText(reason),
    `${id} needs a reason to change its severity.`,
  );
  ensure(
    verdict.verdict !== 'settled' ||
      severity === 'polish' ||
      ['design', 'ethan'].includes(decidedBy),
    `${id} is more than polish, so only the design or Ethan can settle it.`,
  );
  return {
    ...problem,
    decidedBy,
    reason,
    severity,
    status: verdict.verdict,
    verifiedBy: by,
  };
};

export const verify = (state, verdicts) =>
  verdicts.reduce(
    (next, verdict) =>
      updateProblems(next, [verdict.id], (problem) =>
        applyVerdict(problem, verdict),
      ),
    state,
  );

export const markFixed = (state, ids) => {
  const { number } = getCurrent(state);
  return updateProblems(state, ids, (problem) => {
    ensure(isOpen(problem), `${problem.id} is ${problem.status}, not open.`);
    return { ...problem, fixedIn: number, status: 'fixed' };
  });
};

export const startStep = (state, name, now) => {
  const current = getCurrent(state);
  return {
    ...state,
    current: { ...current, started: { ...current.started, [name]: now } },
  };
};

export const endStep = (state, name, now) => {
  const current = getCurrent(state);
  const { [name]: startedAt, ...started } = current.started;
  ensure(startedAt !== undefined, `The ${name} step was not started.`);
  const total = (current.steps[name] ?? 0) + now - startedAt;
  return {
    ...state,
    current: {
      ...current,
      started,
      steps: { ...current.steps, [name]: total },
    },
  };
};

export const closeRound = (state, { notCovered, now, rubric, speed }) => {
  const { checks, kind, number, openedAt, regraded, started, steps } =
    getCurrent(state);
  const reported = state.problems.filter(({ status }) => status === 'reported');
  ensure(
    reported.length === 0,
    `Not verified yet: ${reported.map(({ id }) => id).join(', ')}`,
  );
  ensure(
    Object.keys(started).length === 0,
    `Still running: ${Object.keys(started).join(', ')}`,
  );
  const fixed = state.problems.filter(({ fixedIn }) => fixedIn === number);
  const required =
    kind === 'partial'
      ? new Set(fixed.map(({ check }) => categoryOf(rubric, check)))
      : new Set(rubric.map(({ name }) => name));
  const ungraded = [...required].filter((name) => !regraded.includes(name));
  ensure(ungraded.length === 0, `Not graded yet: ${ungraded.join(', ')}`);
  ensure(hasText(speed), 'A round needs its speed change.');
  ensure(Array.isArray(notCovered), 'A round needs its notCovered list.');

  const snapshot = {
    checks,
    known: allChecks(rubric),
    problems: state.problems
      .filter(isOpen)
      .map(({ check, id, severity, status }) => ({
        check,
        id,
        severity,
        status,
      })),
  };
  return {
    ...state,
    current: null,
    rounds: [
      ...state.rounds,
      {
        ...snapshot,
        closedAt: now,
        fixed: fixed.map(({ id }) => id),
        kind,
        notCovered,
        number,
        open: snapshot.problems.length,
        openedAt,
        scores: scoreRound({ ...snapshot, rubric }),
        speed,
        steps,
      },
    ],
  };
};
