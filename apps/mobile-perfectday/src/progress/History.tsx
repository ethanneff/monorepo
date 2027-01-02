import { View } from '@shared/components';
import { describeBlock, describeStep } from '@/library/texts';
import { type ScreenProperties } from '@/navigation/routes';
import { getSteps } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { useDay } from '@/store/store';
import { Page } from '@/ui/Page';
import { useNow } from '@/ui/useNow';
import { Words } from '@/ui/Words';
import { countBlock, countStep } from './count';
import { CountLine } from './CountLine';

/** One block step by step, so it shows which one is left out. */
export const HistoryScreen = ({ route }: ScreenProperties<'History'>) => {
  const state = useDay();
  const today = getAppDay(useNow());
  const block = state.blocks[route.params.blockId];
  const { done, of } = countBlock(state, block, today);

  return (
    <Page
      header={
        <View gap={4}>
          <Words
            title={describeBlock(block).name}
            variant="hero"
          />
          <Words
            title={`Done ${done} of ${of} times in the last four weeks.`}
          />
        </View>
      }
    >
      <Words
        title="Step by step"
        variant="section"
      />
      {getSteps(state, block.id).map((step) => (
        <CountLine
          done={Math.min(of, countStep(state, step, today))}
          key={step.id}
          name={describeStep(step).name}
          of={of}
        />
      ))}
      <Words
        color="mutedForeground"
        title="A step that is often left out can go, or come first. The weekly review offers both."
        variant="note"
      />
    </Page>
  );
};
