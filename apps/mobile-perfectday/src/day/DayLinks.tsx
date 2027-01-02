import { View } from '@shared/components';
import { addDays } from '@shared/time';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { listPast } from '@/progress/listPast';
import { getBlockDay } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';

/** Ways on from the list of the day: yesterday, and all ready-made blocks. */
export const DayLinks = ({ today }: { readonly today: string }) => {
  const navigation = useAppNavigation();
  const yesterday = addDays(today, -1);
  // Only when something was left open, so nobody is asked about a good day.
  const isOpen = useDay((state) =>
    listPast(state, yesterday, true).some(
      ({ block }) => getBlockDay(state, block.id, yesterday)?.isDone !== true,
    ),
  );
  const openYesterday = useCallback(() => {
    navigation.navigate('PastDay', { day: yesterday });
  }, [navigation, yesterday]);
  const seeAll = useCallback(() => {
    navigation.navigate('Library');
  }, [navigation]);

  return (
    <View gap={8}>
      {isOpen ? (
        <BigButton
          label="Tick something for yesterday"
          onPress={openYesterday}
          small
          tone="quiet"
        />
      ) : null}
      <BigButton
        label="See all ready-made blocks"
        onPress={seeAll}
        small
        tone="line"
      />
    </View>
  );
};
