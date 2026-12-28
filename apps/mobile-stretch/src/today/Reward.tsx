import { Row, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { now } from '@/clock';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { findEntry } from '@/store/entries';
import { selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Announcement } from '@/ui/Announcement';
import { categories } from '@/ui/categories';
import { GradientCard } from '@/ui/GradientCard';
import { Page } from '@/ui/Page';
import { RingMeter } from '@/ui/RingMeter';
import { SectionTitle } from '@/ui/SectionTitle';
import { Stat } from '@/ui/Stat';
import { useTextSize } from '@/ui/useTextSize';
import { EntryRow } from './EntryRow';
import { getJourneyLine } from './getJourneyLine';
import { getReward } from './getReward';
import { GoneChallenge } from './GoneChallenge';
import { LevelLine } from './LevelLine';
import { useArrival } from './useArrival';

const FELT_LONGER = 4;

const getTitle = ({ day, longer }: Entry, today: string): string => {
  if ((longer ?? 0) >= FELT_LONGER) return 'That day just got wider';

  return day === today
    ? 'You kept a piece of today'
    : 'You kept a piece of that day';
};

export const RewardScreen = ({ route }: ScreenProperties<'Reward'>) => {
  const { entryId } = route.params;
  const navigation = useAppNavigation();
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);
  const entry = findEntry({ entries }, entryId);
  const hasArrived = useArrival();
  const { isShort } = useTextSize();
  const today = getDay(now());
  const isTodayDone = selectToday({ entries }, today)?.status === 'done';

  const handleClose = useCallback(() => {
    navigation.navigate('Tabs', { screen: 'Today' }, { pop: true });
  }, [navigation]);

  if (entry?.status !== 'done' || entry.deletedAt !== undefined) {
    return <GoneChallenge />;
  }

  const reward = getReward(Object.values(entries), entry, today);
  const title = getTitle(entry, today);
  const level =
    reward.isNewLevel && reward.category
      ? ` You reached ${categories[reward.category].title} level ${reward.level}.`
      : '';

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleClose}
          title={isTodayDone ? 'See you tomorrow' : 'Show me today’s'}
        />
      }
      lead={getJourneyLine({ entries, journey }, entry)}
      title={title}
    >
      <Announcement text={`${title}. ${reward.points} points.${level}`} />
      <GradientCard
        fills={!isShort}
        justifyContent="center"
      >
        <RingMeter
          hasArrived={hasArrived}
          hasRings
          isOnGradient
          newDays={reward.newDays}
          previous={reward.previousMeter}
          size={isShort ? 'small' : 'large'}
          value={reward.meter}
        />
      </GradientCard>
      <Row>
        <Stat
          label="points"
          value={`+${reward.points}`}
        />
        <Stat
          label={reward.streak === 1 ? 'day in a row' : 'days in a row'}
          value={reward.streak}
        />
        <Stat
          label={reward.restsLeft === 1 ? 'rest day left' : 'rest days left'}
          value={reward.restsLeft}
        />
      </Row>
      <View gap={spacing.$4}>
        <SectionTitle title="Saved as a memory" />
        <EntryRow entry={entry} />
      </View>
      {reward.category ? (
        <LevelLine
          category={reward.category}
          isNew={reward.isNewLevel}
          level={reward.level}
          toNext={reward.toNextLevel}
        />
      ) : null}
    </Page>
  );
};
