export const POINTS = { flaw: 0.75, hurts: 2, polish: 0.1, stops: 5 };
const NO_EVIDENCE = 1;

/** Each list runs from what to fix first to what to fix last. */
export const ORDER = {
  harm: ['stops', 'loses', 'misleads', 'slows', 'looks'],
  ltv: ['high', 'some', 'none'],
  hits: ['most', 'some', 'few'],
  effort: ['S', 'M', 'L'],
};

export const isOpen = ({ status }) => status === 'open';

const round = (value) => Math.max(0, Math.round(value * 100) / 100);

/**
 * `known` lists the checks that existed when the round was graded, so a check
 * added later does not mark down an earlier round.
 */
export const scoreRound = ({ checks, known, problems, rubric }) =>
  Object.fromEntries(
    rubric.map(({ checks: ids, name }) => {
      const graded = known ? ids.filter((id) => known.includes(id)) : ids;
      const missing = graded.filter(
        (id) => (checks[id] ?? 'missing') === 'missing',
      ).length;
      const lost = problems
        .filter((problem) => isOpen(problem) && ids.includes(problem.check))
        .reduce((sum, { severity }) => sum + POINTS[severity], 0);
      return [name, round(10 - missing * NO_EVIDENCE - lost)];
    }),
  );

export const rank = (problems) =>
  problems.filter(isOpen).sort((a, b) => {
    for (const [key, values] of Object.entries(ORDER)) {
      const difference = values.indexOf(a[key]) - values.indexOf(b[key]);
      if (difference !== 0) return difference;
    }
    return a.id.localeCompare(b.id);
  });
