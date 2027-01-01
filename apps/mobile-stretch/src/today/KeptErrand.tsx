import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { ERRAND_DAYS } from '@/challenges/pickErrand';
import { useAppNavigation } from '@/navigation/routes';
import { addDays } from '@/rules/days';
import { getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { Words } from '@/ui/Words';
import { letGo } from './letGo';
import { NoteCard } from './NoteCard';
import { getWeekday } from './weekdays';

/** The challenge someone keeps for their next errand, until it is done or let go. */
export const KeptErrand = ({ entry }: { readonly entry: Entry }) => {
  const navigation = useAppNavigation();
  const hard = useStretch(({ choices }) => choices.hard);
  const { day, id } = entry;

  const handleDone = useCallback(() => {
    // Having begun keeps it open here if another phone lets go of it now.
    useStretch.getState().actions.saveDraft(id, {});
    navigation.navigate('Reflect', { entryId: id });
  }, [id, navigation]);

  const handleLetGo = useCallback(() => {
    void letGo(id);
  }, [id]);

  return (
    <NoteCard
      actions={[
        { onPress: handleDone, title: 'I did this one' },
        { onPress: handleLetGo, title: 'Let it go' },
      ]}
      text={getEntryText(entry, hard) ?? ''}
      title="For your next errand"
    >
      <View paddingTop={spacing.$8}>
        <Words
          size="detail"
          title={`Open until ${getWeekday(addDays(day, ERRAND_DAYS - 1))}`}
        />
      </View>
    </NoteCard>
  );
};
