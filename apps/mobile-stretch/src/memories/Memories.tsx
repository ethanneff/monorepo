import { useTheme, View } from '@shared/components';
import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useMemo } from 'react';
import { useAccess } from '@/access';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getLatestWeek } from '@/recap/weeks';
import { getDay } from '@/rules/days';
import { selectDone, selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { EmptyState } from '@/ui/EmptyState';
import { Heading } from '@/ui/Heading';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Page } from '@/ui/Page';
import { PlusRow } from '@/ui/PlusRow';
import { Words } from '@/ui/Words';
import { formatWeek } from './formatWeek';
import { getMemoryRows, type Row } from './getMemoryRows';
import { MemoryItem } from './MemoryItem';
import { SearchLink } from './SearchLink';
import { WeekTitle } from './WeekTitle';
import { WeekWaiting } from './WeekWaiting';

const TITLE = 'Memories';
const INSIGHTS = 'Which days feel longest to you';

const getKey = (row: Row): string =>
  row.type === 'week' ? row.week : row.entry.id;

const getType = ({ type }: Row): string => type;

export const MemoriesScreen = () => {
  const { spacing } = useTheme();
  const navigation = useAppNavigation();
  const { isPlus } = useAccess();
  const today = getDay(now());
  const entries = useStretch(selectDone);
  const waiting = useStretch((state) => selectRecapDue(state, now()));
  const latest = useStretch((state) => getLatestWeek(state, now()));
  const { older, rows } = useMemo(
    () => getMemoryRows({ entries, isPlus, today }),
    [entries, isPlus, today],
  );

  const handleInsights = useCallback(() => {
    navigation.navigate('Insights');
  }, [navigation]);

  const handleOlder = useCallback(() => {
    navigation.navigate('Offer', { feature: 'memories', trigger: 'feature' });
  }, [navigation]);

  const handleToday = useCallback(() => {
    navigation.navigate('Tabs', { screen: 'Today' });
  }, [navigation]);

  const renderRow: ListRenderItem<Row> = useCallback(
    ({ item }) =>
      item.type === 'memory' ? (
        <MemoryItem entry={item.entry} />
      ) : (
        <WeekTitle
          hasRecap={
            latest !== undefined && item.week <= latest && item.week !== waiting
          }
          title={formatWeek(item.week, today)}
          week={item.week}
        />
      ),
    [latest, today, waiting],
  );

  if (entries.length === 0) {
    return (
      <Page title={TITLE}>
        <EmptyState
          action={{ onPress: handleToday, title: 'Go to today' }}
          detail="Finish a challenge, and that day is kept here with your note and photo."
          icon={icons.memories}
          title="Your first memory is one challenge away"
        />
      </Page>
    );
  }

  return (
    <Page scrolls={false}>
      <FlashList
        contentContainerStyle={{
          paddingBottom: spacing.$32,
          paddingHorizontal: spacing.$24,
          paddingTop: spacing.$24,
        }}
        data={rows}
        getItemType={getType}
        keyExtractor={getKey}
        ListFooterComponent={
          older === 0 ? null : (
            <View paddingTop={spacing.$24}>
              <PlusRow
                detail="See and search every one of them"
                icon={icons.memories}
                onPress={handleOlder}
                title={
                  older === 1
                    ? '1 older memory is kept safe'
                    : `${older} older memories are kept safe`
                }
              />
            </View>
          )
        }
        ListHeaderComponent={
          // The room a memory leaves under it, so the first week is like the rest.
          <View
            gap={spacing.$16}
            paddingBottom={spacing.$12}
          >
            <Heading
              size="title"
              title={TITLE}
            />
            {waiting === undefined ? null : <WeekWaiting week={waiting} />}
            <View gap={spacing.$8}>
              <SearchLink isPlus={isPlus} />
              {isPlus ? (
                <ListRow
                  detail={INSIGHTS}
                  icon={icons.insights}
                  onPress={handleInsights}
                  title="Insights"
                />
              ) : (
                <PlusRow
                  detail={INSIGHTS}
                  icon={icons.insights}
                  onPress={handleInsights}
                  title="Insights"
                />
              )}
            </View>
            {rows.length === 0 ? (
              <Words
                color="mutedForeground"
                title="Nothing from the last 30 days yet. Your next challenge will be the first."
              />
            ) : null}
          </View>
        }
        renderItem={renderRow}
        // The page's own space, so rows slide under the edges of the screen.
        style={{ marginHorizontal: -spacing.$24, marginTop: -spacing.$24 }}
      />
    </Page>
  );
};
