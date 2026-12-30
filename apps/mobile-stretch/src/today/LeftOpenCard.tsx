import { useCallback } from 'react';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { findDraft, getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { formatDay } from '@/ui/formatDay';
import { letGo } from './letGo';
import { NoteCard } from './NoteCard';

type Properties = {
  readonly entry: Entry;
  readonly hasDraft: boolean;
};

/** An earlier day's challenge, to finish or to let go. */
export const LeftOpenCard = ({ entry, hasDraft }: Properties) => {
  const navigation = useAppNavigation();
  const { day, id } = entry;
  const draft = useStretch((state) => findDraft(state, id));
  // "Done it" leaves an empty draft, so what is left is to answer.
  const isBegun = draft !== undefined;
  const hard = useStretch(({ choices }) => choices.hard);
  // Another phone can have swapped today's while someone wrote about it here.
  const when = day === getDay(now()) ? 'earlier today' : formatDay(day);
  const draftTitle = `${draft?.note?.trim() ? 'A note' : 'Unfinished'} from ${when}`;

  const handleFinish = useCallback(() => {
    navigation.navigate(isBegun ? 'Reflect' : 'Challenge', { entryId: id });
  }, [id, isBegun, navigation]);

  const handleLetGo = useCallback(() => {
    void letGo(id);
  }, [id]);

  return (
    <NoteCard
      actions={[
        { onPress: handleFinish, title: 'Finish it' },
        { onPress: handleLetGo, title: 'Let it go' },
      ]}
      text={getEntryText(entry, hard) ?? ''}
      title={hasDraft ? draftTitle : 'Yesterday’s is still open'}
    />
  );
};
