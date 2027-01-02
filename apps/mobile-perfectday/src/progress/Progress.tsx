import { View } from '@shared/components';
import { getWeekStart } from '@shared/time';
import { getBlocks, getDoneDays } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { countSkipsLeft } from '@/rules/misses';
import { compareWeeks } from '@/rules/progress';
import { countGoodWeeks, getWeek, GOOD } from '@/rules/weeks';
import { useDay } from '@/store/store';
import { count } from '@/ui/format';
import { Page } from '@/ui/Page';
import { useNow } from '@/ui/useNow';
import { Words } from '@/ui/Words';
import { BlockLine } from './BlockLine';
import { Calendar } from './Calendar';
import { PastReviews } from './PastReviews';
import { ThenAndNow } from './ThenAndNow';
import { WeekStrip } from './WeekStrip';

const sayTitle = (weeks: number, good: number): string => {
  if (weeks === 0) {
    return good === 0 ? 'A new week' : `${count(good, 'good day')} this week`;
  }

  return weeks === 1 ? 'A good week' : `${weeks} good weeks in a row`;
};

/** How it has gone: the weeks in a row, each day, each block, and then and now. */
export const ProgressScreen = () => {
  const state = useDay();
  const today = getAppDay(useNow());
  const week = getWeek(state, today, today);
  const good = week.filter(({ kind }) => kind === 'done').length;
  const spare = countSkipsLeft(state, today);
  const blocks = getBlocks(state);
  const weeks = compareWeeks(state, today);

  return (
    <Page
      header={
        <View gap={4}>
          <Words
            title={sayTitle(countGoodWeeks(state, today), good)}
            variant="hero"
          />
          <Words
            title={`A week is good with ${GOOD} good days, so you have two to spare. ${count(new Set(getDoneDays(state)).size, 'good day')} so far.`}
          />
        </View>
      }
      kind="tab"
    >
      <View gap={10}>
        <Words
          title="This week"
          variant="section"
        />
        <WeekStrip today={today} />
        <Words
          color="mutedForeground"
          title={`${spare === 0 ? 'No spare days' : count(spare, 'spare day')} left this week`}
          variant="note"
        />
      </View>
      <Calendar
        key={getWeekStart(today)}
        today={today}
      />
      {blocks.length === 0 ? null : (
        <View gap={6}>
          <Words
            title="Your blocks, last four weeks"
            variant="section"
          />
          {blocks.map((block) => (
            <BlockLine
              block={block}
              key={block.id}
              today={today}
            />
          ))}
        </View>
      )}
      {weeks ? <ThenAndNow weeks={weeks} /> : null}
      <PastReviews />
    </Page>
  );
};
