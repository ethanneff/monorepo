import { View } from '@shared/components';
import { addDays } from '@shared/time';
import { useCallback } from 'react';
import { describeBlock, describeStep } from '@/library/texts';
import { getBlocks, getDoneDays, getSteps } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { getDueBlock } from '@/rules/due';
import { getLevel } from '@/rules/level';
import { countSkipsLeft } from '@/rules/misses';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Fact } from '@/ui/Fact';
import { count } from '@/ui/format';
import { Page } from '@/ui/Page';
import { PetHeader } from './PetHeader';

type Properties = {
  readonly now: number;
  /** Shows the whole block instead. */
  readonly onOpen: () => void;
  readonly onTick: (blockId: string) => void;
};

/** After a missed day: one step, and what stayed. Nothing says what was missed. */
export const ComeBack = ({ now, onOpen, onTick }: Properties) => {
  const state = useDay();
  const today = getAppDay(now);
  const block = getDueBlock(state, now) ?? getBlocks(state)[0];
  const step = getSteps(state, block.id).find(({ isCore }) => isCore);
  const done = getDoneDays(state);
  const lately = new Set(done.filter((day) => day > addDays(today, -14))).size;

  const skips = countSkipsLeft(state, today);

  const tick = useCallback(() => {
    if (!step) {
      return;
    }

    useDay.getState().actions.tick(step.id);
    onTick(block.id);
  }, [block.id, onTick, step]);

  return (
    <Page
      header={
        <PetHeader
          fallback="One step is enough"
          mood="sad"
          note="A small start is a good start."
        />
      }
      kind="tab"
      tint="muted"
    >
      {step ? (
        <BigButton
          label={describeStep(step).name}
          onPress={tick}
        />
      ) : null}
      <BigButton
        label={`Do all of ${describeBlock(block).name}`}
        onPress={onOpen}
        tone="line"
      />
      <View
        gap={10}
        marginTop="auto"
        paddingTop={8}
      >
        <Fact
          label="Your level"
          value={`Still ${getLevel(done.length).level}`}
        />
        <Fact
          label="Last 14 days"
          value={count(lately, 'good day')}
        />
        {skips === 0 ? null : (
          <Fact
            label="Free skips left this week"
            value={`${skips} of 2`}
          />
        )}
      </View>
    </Page>
  );
};
