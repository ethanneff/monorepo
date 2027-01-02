import { View } from '@shared/components';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { byPosition, getBlockDay, getBlocks } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { getDueBlock } from '@/rules/due';
import { isPlanned } from '@/rules/pace';
import { useDay } from '@/store/store';
import { Notices } from '@/today/Notices';
import { BigButton } from '@/ui/BigButton';
import { count } from '@/ui/format';
import { Page } from '@/ui/Page';
import { useNow } from '@/ui/useNow';
import { Words } from '@/ui/Words';
import { BlockRow } from './BlockRow';

/** All blocks in the order of the day, and when the next one opens. */
export const MyDayScreen = () => {
  const state = useDay();
  const now = useNow();
  const today = getAppDay(now);
  const due = getDueBlock(state, now);
  const navigation = useAppNavigation();
  const all = getBlocks(state);
  const blocks = all.filter((block) => isPlanned(state, block, today));
  const others = all.filter((block) => !blocks.includes(block));
  const paused = Object.values(state.blocks)
    .filter((block) => block.state === 'paused')
    .sort(byPosition);
  const done = blocks.filter(
    ({ id }) => getBlockDay(state, id, today)?.isDone === true,
  ).length;
  const seeAll = useCallback(() => {
    navigation.navigate('Library');
  }, [navigation]);

  return (
    <Page
      footer={
        <BigButton
          label="See all ready-made blocks"
          onPress={seeAll}
          small
          tone="line"
        />
      }
      header={
        <View gap={4}>
          <Words
            title="My day"
            variant="hero"
          />
          <Words
            title={
              all.length === 0
                ? 'No blocks yet.'
                : `${done} of ${count(blocks.length, 'block')} done today`
            }
          />
        </View>
      }
      kind="tab"
    >
      {blocks.map((block) => (
        <BlockRow
          block={block}
          isDue={due?.id === block.id}
          key={block.id}
          today={today}
        />
      ))}
      <Notices now={now} />
      {others.length === 0 ? null : (
        <View gap={10}>
          <Words
            title="On other days"
            variant="section"
          />
          {others.map((block) => (
            <BlockRow
              block={block}
              isDue={false}
              key={block.id}
              today={today}
            />
          ))}
        </View>
      )}
      {paused.length === 0 ? null : (
        <View gap={10}>
          <Words
            title="Paused"
            variant="section"
          />
          {paused.map((block) => (
            <BlockRow
              block={block}
              isDue={false}
              key={block.id}
              today={today}
            />
          ))}
        </View>
      )}
    </Page>
  );
};
