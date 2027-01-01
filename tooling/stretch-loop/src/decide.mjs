const TARGET = 9;
const LIMIT = 10;
const FULL_EVERY = 3;

const lowest = ({ scores }) => Math.min(...Object.values(scores));

const isProgress = (before, after) =>
  lowest(after) > lowest(before) || after.open < before.open;

/** Says what happens after the last closed round: another round, a pause, or done. */
export const decide = (rounds, { resumedAfter = 0 } = {}) => {
  const last = rounds.at(-1);
  if (!last) return { action: 'round', kind: 'full' };

  if (lowest(last) > TARGET) {
    if (last.kind === 'confirm') return { action: 'done' };
    return {
      action: 'round',
      kind: last.kind === 'full' ? 'confirm' : 'full',
    };
  }

  const recent = rounds.filter(
    ({ kind, number }) => kind !== 'confirm' && number > resumedAfter,
  );
  if (recent.length >= LIMIT) {
    return { action: 'pause', reason: `${LIMIT} rounds` };
  }
  const [first, second, third] = recent.slice(-3);
  if (third && !isProgress(first, second) && !isProgress(second, third)) {
    return { action: 'pause', reason: 'no progress' };
  }

  const isFull = (rounds.length + 1) % FULL_EVERY === 0;
  return { action: 'round', kind: isFull ? 'full' : 'partial' };
};
