import { count as formatCount } from '@/today/count';

type Input = {
  activeDays: number;
  /** From the starting point to this week. Above zero, the week felt longer. */
  change: number | undefined;
  /** Such as "Last week". */
  name: string;
};

const getTitle = ({ activeDays, change, name }: Input): string => {
  if (change === undefined) {
    return `${name} had ${formatCount(activeDays, 'day')} with something new`;
  }

  if (change === 0) return `${name} felt about the same as when you started`;

  const little = Math.abs(change) === 1 ? 'a little ' : '';

  return change > 0
    ? `${name} felt ${little}longer than when you started`
    : `${name} went by ${little}faster than when you started`;
};

const getLead = ({ activeDays, change }: Input): string => {
  if (change === undefined) return 'Here is what you made of it.';
  if (change > 0) return 'Here is what was in it.';

  const kept =
    activeDays === 1
      ? 'You still did something new on 1 day, and it is yours to keep.'
      : `You still did something new on ${activeDays} days, and those are yours to keep.`;

  return `${change === 0 ? 'No change this time.' : 'Some weeks do that.'} ${kept}`;
};

/** What a week amounted to, in honest words whichever way it went. */
export const describeRecap = (
  input: Input,
): { lead: string; title: string } => ({
  lead: getLead(input),
  title: getTitle(input),
});
