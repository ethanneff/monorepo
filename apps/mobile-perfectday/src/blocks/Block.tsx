import { View } from '@shared/components';
import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getBlockDay, getSteps } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { useDay } from '@/store/store';
import { Checklist } from '@/today/Checklist';
import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { useNow } from '@/ui/useNow';
import { Words } from '@/ui/Words';
import { resumeBlock } from './resumeBlock';
import { Waiting } from './Waiting';

const ignore = (): undefined => undefined;

/** One block, at any time of the day. */
export const BlockScreen = ({ route }: ScreenProperties<'Block'>) => {
  const { blockId } = route.params;
  const state = useDay();
  const navigation = useAppNavigation();
  const today = getAppDay(useNow());
  const block = state.blocks[blockId];
  const { name, startsWhen } = describeBlock(block);
  const waiting = getSteps(state, blockId, 'waiting');
  const isDone = getBlockDay(state, blockId, today)?.isDone === true;
  const isPaused = block.state === 'paused';

  const edit = useCallback(() => {
    navigation.navigate('EditBlock', { blockId });
  }, [blockId, navigation]);
  const finish = useCallback(() => {
    navigation.navigate('Done', { blockId });
  }, [blockId, navigation]);
  const resume = useCallback(() => {
    resumeBlock(blockId, () => {
      navigation.navigate('Plus');
    });
  }, [blockId, navigation]);

  return (
    <Page
      footer={
        <View gap={8}>
          {isDone ? (
            <BigButton
              label={`Finish ${name}`}
              onPress={finish}
            />
          ) : null}
          <BigButton
            label="Change this block"
            onPress={edit}
            tone="line"
          />
        </View>
      }
      header={
        <View gap={4}>
          <Words
            title={name}
            variant="hero"
          />
          {startsWhen === undefined ? null : <Words title={startsWhen} />}
          {block.why === undefined ? null : (
            <Words title={`Your why: ${block.why}`} />
          )}
        </View>
      }
    >
      {isPaused ? (
        <BigButton
          label="Start it again"
          onPress={resume}
        />
      ) : (
        <Checklist
          blockId={blockId}
          onTick={ignore}
          today={today}
        />
      )}
      {waiting.length === 0 ? null : (
        <View gap={12}>
          <Words
            title="Joins later"
            variant="section"
          />
          {waiting.map((step) => (
            <Waiting
              key={step.id}
              step={step}
            />
          ))}
        </View>
      )}
    </Page>
  );
};
