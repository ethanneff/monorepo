import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { getBlocks, getSteps } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { getDueBlock } from '@/rules/due';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { PetHeader } from './PetHeader';
import { StepRow } from './StepRow';
import { StillThere } from './StillThere';

type Properties = {
  readonly now: number;
  /** Shows the whole block instead. */
  readonly onOpen: () => void;
  readonly onTick: (blockId: string) => void;
};

/** After a missed day: one step, and what stayed. Nothing says what was missed. */
export const ComeBack = ({ now, onOpen, onTick }: Properties) => {
  const state = useDay();
  const block = getDueBlock(state, now) ?? getBlocks(state)[0];
  const step = getSteps(state, block.id).find(({ isCore }) => isCore);

  const handleTick = useCallback(() => {
    onTick(block.id);
  }, [block.id, onTick]);

  return (
    <Page
      header={
        <PetHeader
          fallback="Welcome back"
          mood="sad"
          note="One small step is enough today."
        />
      }
      kind="tab"
      tint="muted"
    >
      {step ? (
        <StepRow
          isDone={false}
          isOnly
          onTick={handleTick}
          step={step}
        />
      ) : null}
      <BigButton
        label={`Do all of ${describeBlock(block).name}`}
        onPress={onOpen}
        tone="line"
      />
      <StillThere today={getAppDay(now)} />
    </Page>
  );
};
