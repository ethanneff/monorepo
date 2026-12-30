import { useTheme, View } from '@shared/components';
import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAccess } from '@/access';
import { useAppNavigation } from '@/navigation/routes';
import { selectDone } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { Announcement } from '@/ui/Announcement';
import { EmptyState } from '@/ui/EmptyState';
import { Field } from '@/ui/Field';
import { icons } from '@/ui/icons';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { findMemories } from './findMemories';
import { MemoryItem } from './MemoryItem';

const getKey = ({ id }: Entry): string => id;

const renderMemory: ListRenderItem<Entry> = ({ item }) => (
  <MemoryItem entry={item} />
);

const getResult = (count: number, words: string): string => {
  if (words === '') {
    return 'Try a word from a note, a kind of challenge, or a month.';
  }

  if (count === 0) return `Nothing with “${words}”`;

  return count === 1 ? '1 memory' : `${count} memories`;
};

export const SearchScreen = () => {
  const { spacing } = useTheme();
  const navigation = useAppNavigation();
  const { isPlus } = useAccess();
  const entries = useStretch(selectDone);
  const [query, setQuery] = useState('');
  const words = useDeferredValue(query).trim();
  const found = useMemo(() => findMemories(entries, words), [entries, words]);
  const result = getResult(found.length, words);

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { feature: 'search', trigger: 'feature' });
  }, [navigation]);

  if (!isPlus) {
    return (
      <Page>
        <EmptyState
          action={{ onPress: handleOffer, title: 'See Oddquest+' }}
          detail="Find any day again by a word you wrote, a kind of challenge, or a month."
          icon={icons.search}
          title="Search is part of Oddquest+"
        />
      </Page>
    );
  }

  return (
    <Page scrolls={false}>
      <View
        flex={1}
        gap={spacing.$12}
      >
        <Field
          hidesLabel
          kind="search"
          label="Search"
          onChange={setQuery}
          placeholder="A word, a place, a month"
          returnKeyType="search"
          startsOpen
        />
        {words === '' ? null : <Announcement text={result} />}
        <Words
          color="mutedForeground"
          title={result}
        />
        <FlashList
          contentContainerStyle={{
            paddingBottom: spacing.$32,
            paddingHorizontal: spacing.$24,
          }}
          data={found}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          keyExtractor={getKey}
          renderItem={renderMemory}
          style={{ marginHorizontal: -spacing.$24 }}
        />
      </View>
    </Page>
  );
};
