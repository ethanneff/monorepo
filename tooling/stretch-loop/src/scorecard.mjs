import { decide } from './decide.mjs';
import { scoredRounds } from './record.mjs';
import { rank } from './score.mjs';

const minutes = (milliseconds) => `${(milliseconds / 60_000).toFixed(1)} min`;

const signed = (value) =>
  value === undefined || value === 0
    ? '-'
    : `${value > 0 ? '+' : ''}${value.toFixed(2)}`;

const describe = (next) =>
  next.action === 'round'
    ? `Next: a ${next.kind} round.`
    : next.action === 'pause'
      ? `Paused for Ethan: ${next.reason}.`
      : 'Done.';

const listProblems = (problems) =>
  problems.length === 0
    ? ['None.']
    : problems.map(
        ({ check, id, place, problem, severity }) =>
          `- **${id}** (${check}, ${severity}) ${place}: ${problem}`,
      );

export const formatRanked = (state, limit) =>
  listProblems(rank(state.problems).slice(0, limit)).join('\n');

/** The report Ethan reads after a round closes. */
export const formatScorecard = (state, rubric) => {
  const rounds = scoredRounds(state, rubric);
  const round = rounds.at(-1);
  const before = rounds.at(-2);
  const scores = Object.entries(round.scores);
  const [name, low] = scores.reduce((a, b) => (b[1] < a[1] ? b : a));
  const over = scores.filter(([, score]) => score > 9).length;
  const steps = Object.entries(round.steps).sort((a, b) => b[1] - a[1]);
  const waiting = state.problems.filter(({ status }) => status === 'waiting');
  const waitingChecks = Object.entries(round.checks)
    .filter(([, status]) => status === 'waiting')
    .map(([id]) => id);

  return [
    `# Round ${round.number} (${round.kind})`,
    '',
    `${over} of ${scores.length} categories are over 9. Lowest: ${name}, ${low}. Open problems: ${round.open}. ${describe(decide(rounds, state))}`,
    '',
    '| Category | Score | Change |',
    '| --- | --- | --- |',
    ...scores.map(
      ([category, score]) =>
        `| ${category} | ${score} | ${signed(before && score - before.scores[category])} |`,
    ),
    '',
    '## Fix first',
    '',
    formatRanked(state, 10),
    '',
    `Fixed this round: ${round.fixed.join(', ') || 'none'}.`,
    '',
    '## Time',
    '',
    '| Step | This round | Last round |',
    '| --- | --- | --- |',
    ...steps.map(
      ([step, time]) =>
        `| ${step} | ${minutes(time)} | ${before?.steps[step] === undefined ? '-' : minutes(before.steps[step])} |`,
    ),
    '',
    `Speed change: ${round.speed}`,
    '',
    '## Waiting on Ethan',
    '',
    ...listProblems(waiting),
    ...(waitingChecks.length > 0
      ? ['', `Checks waiting: ${waitingChecks.join(', ')}.`]
      : []),
    '',
    '## Not covered',
    '',
    ...(round.notCovered.length > 0
      ? round.notCovered.map((item) => `- ${item}`)
      : ['Nothing.']),
    '',
  ].join('\n');
};
