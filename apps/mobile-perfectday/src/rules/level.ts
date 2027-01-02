/** How many finished blocks each level after the first takes. */
const LEVELS = [3, 10, 25, 50, 90, 150, 220, 300];

/**
The pet's level, counted from finished blocks. It can't drop, because past days
stay. `share` is how far it is to the next one.
*/
export const getLevel = (
  done: number,
): { level: number; next?: number; share: number } => {
  const passed = LEVELS.filter((count) => count <= done).length;
  const from = passed === 0 ? 0 : LEVELS[passed - 1];
  const next = LEVELS.at(passed);

  return {
    level: passed + 1,
    ...(next === undefined
      ? { share: 1 }
      : { next: next - done, share: (done - from) / (next - from) }),
  };
};
