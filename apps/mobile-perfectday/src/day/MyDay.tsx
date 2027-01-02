import { View } from '@shared/components';
import { byPosition, getBlockDay, getBlocks } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { getDueBlock } from '@/rules/due';
import { useDay } from '@/store/store';
import { Notices } from '@/today/Notices';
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
  const blocks = getBlocks(state);
  const paused = Object.values(state.blocks)
    .filter((block) => block.state === 'paused')
    .sort(byPosition);
  const done = blocks.filter(
    ({ id }) => getBlockDay(state, id, today)?.isDone === true,
  ).length;

  return (
    <Page
      header={
        <View gap={4}>
          <Words
            title="My day"
            variant="hero"
          />
          <Words
            title={
              blocks.length === 0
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
