import { describeBlock, describeStep } from '@/library/texts';
import { byPosition, compareDays, getSteps } from '@/rules/blocks';
import { type Rows } from '@/types';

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
        ...getSteps(state, block.id).map((step) => {
          const { name: text } = describeStep(step);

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

/** Everything someone wrote and did, as text that any app can open. */
export const writeCopy = (state: Rows): string =>
  [
    'Best Day Yet: my days',
    ...writeBlocks(state),
    '',
    'What I did, newest day first',
    ...writeDays(state),
  ].join('\n');
