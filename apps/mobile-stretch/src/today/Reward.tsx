import { Row, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useMemo } from 'react';
import { now } from '@/clock';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { findEntry } from '@/store/entries';
import { selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { categories } from '@/ui/categories';
import { GradientCard } from '@/ui/GradientCard';
import { Page } from '@/ui/Page';
import { RingMeter } from '@/ui/RingMeter';
import { SectionTitle } from '@/ui/SectionTitle';
import { Stat } from '@/ui/Stat';
import { useTextSize } from '@/ui/useTextSize';
import { EntryRow } from './EntryRow';
import { getJourneyLine } from './getJourneyLine';
import { getReward, type Reward } from './getReward';
import { GoneChallenge } from './GoneChallenge';
import { LevelLine } from './LevelLine';
import { useArrival } from './useArrival';
import { useSpokenReward } from './useSpokenReward';

const FELT_LONGER = 4;

const getTitle = ({ day, longer }: Entry, today: string): string => {
  if ((longer ?? 0) >= FELT_LONGER) return 'That day just got wider';

  return day === today
    ? 'You kept a piece of today'
    : 'You kept a piece of that day';
};

/** What a screen reader says after the title. */
const describeReward = ({
  category,
  isNewLevel,
  level,
  points,
}: Reward): string =>
  isNewLevel && category
    ? `${points} points. You reached ${categories[category].title} level ${level}.`
    : `${points} points.`;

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
  const reward = useMemo(
    () =>
      entry && isFinished(entry)
        ? getReward(Object.values(entries), entry, today)
        : undefined,
    [entries, entry, today],
  );

  useSpokenReward(reward ? describeReward(reward) : '', hasArrived);

  const handleClose = useCallback(() => {
    navigation.navigate('Tabs', { screen: 'Today' }, { pop: true });
  }, [navigation]);

  if (!entry || !reward) {
    return <GoneChallenge />;
  }

  const level = reward.category ? (
    <LevelLine
      category={reward.category}
      isNew={reward.isNewLevel}
      level={reward.level}
      toNext={reward.toNextLevel}
    />
  ) : null;

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleClose}
          title={isTodayDone ? 'See you tomorrow' : 'Show me today’s'}
        />
      }
      lead={getJourneyLine({ entries, journey }, entry)}
      title={getTitle(entry, today)}
    >
      <GradientCard
        fills={!isShort}
        justifyContent="center"
      >
        <RingMeter
          hasArrived={hasArrived}
          hasRings
          isOnGradient
          newDays={reward.newDays}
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
      {/* News comes before what is the same every day. */}
      {reward.isNewLevel ? level : null}
      <View gap={spacing.$4}>
        <SectionTitle title="Saved as a memory" />
        <EntryRow entry={entry} />
      </View>
      {reward.isNewLevel ? null : level}
    </Page>
  );
};
