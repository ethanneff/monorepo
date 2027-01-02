import { describeBlock, describeStep } from '@/library/texts';
import { sayChoice } from '@/progress/sayChoice';
import { byPosition, compareDays, getSteps } from '@/rules/blocks';
import { type Rows } from '@/types';
import { formatClock, formatWeekdays } from '@/ui/format';

const writeBlocks = (state: Rows): string[] =>
  Object.values(state.blocks)
    .filter((block) => block.state !== 'removed')
    .sort(byPosition)
    .flatMap((block) => {
      const { name, startsWhen } = describeBlock(block);

      return [
        '',
        name,
        ...(startsWhen === undefined ? [] : [`Starts: ${startsWhen}`]),
        ...(block.why === undefined ? [] : [`Your why: ${block.why}`]),
        ...(block.weekdays ? [`Days: ${formatWeekdays(block.weekdays)}`] : []),
        ...(block.remindAt ? [`Reminder: ${formatClock(block.remindAt)}`] : []),
        ...[
          ...getSteps(state, block.id),
          ...getSteps(state, block.id, 'waiting'),
        ].map((step) => {
          const later = step.state === 'waiting' ? ' (joins later)' : '';
          const text = `${describeStep(step).name}${later}`;

          return step.why === undefined
            ? `- ${text}`
            : `- ${text}. Your why: ${step.why}`;
        }),
      ];
    });

const writeDays = (state: Rows): string[] => {
  const days = new Map<string, string[]>();

  for (const { day, isDone, stepId } of Object.values(state.ticks)) {
    if (!(isDone && Object.hasOwn(state.steps, stepId))) {
      continue;
    }

    const { name } = describeStep(state.steps[stepId]);

    days.set(day, [...(days.get(day) ?? []), name]);
  }

  return [...days]
    .sort(([a], [b]) => compareDays(a, b))
    .toReversed()
    .map(([day, names]) => `${day}: ${names.join(', ')}`);
};

const writeReviews = (state: Rows): string[] =>
  Object.values(state.reviews)
    .filter(({ finishedAt }) => finishedAt !== undefined)
    .map(({ week }) => {
      const changes = Object.values(state.choices)
        .filter((choice) => choice.week === week)
        .map((choice) => sayChoice(state, choice));

      return `Week of ${week}: ${changes.length === 0 ? 'kept as it was' : changes.join(', ')}`;
    });

/** Everything someone wrote and did, as text that any app can open. */
export const writeCopy = (state: Rows): string =>
  [
    'Best Day Yet: my days',
    ...Object.values(state.profiles).map(
      ({ petName }) => `My friend: ${petName}`,
    ),
    ...writeBlocks(state),
    '',
    'What I did, newest day first',
    ...writeDays(state),
    '',
    'Weekly reviews',
    ...writeReviews(state),
  ].join('\n');
