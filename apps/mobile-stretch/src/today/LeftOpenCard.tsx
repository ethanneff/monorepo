import { useCallback } from 'react';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { findDraft, getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { confirm } from '@/ui/confirm';
import { formatDay } from '@/ui/formatDay';
import { NoteCard } from './NoteCard';

type Properties = {
  readonly entry: Entry;
  readonly hasDraft: boolean;
  readonly onLetGo: (id: string) => void;
};

/** An earlier day's challenge, to finish or to let go. */
export const LeftOpenCard = ({ entry, hasDraft, onLetGo }: Properties) => {
  const navigation = useAppNavigation();
  const { day, id } = entry;
  const note = useStretch((state) => findDraft(state, id)?.note);
  const prefersEasier = useStretch((state) => state.prefersEasier);
  // Another phone can have swapped today's while someone wrote about it here.
  const when = day === getDay(now()) ? 'earlier today' : formatDay(day);
  const draftTitle = `${note?.trim() ? 'A note' : 'Unfinished'} from ${when}`;

  const handleFinish = useCallback(() => {
    navigation.navigate(hasDraft ? 'Reflect' : 'Challenge', { entryId: id });
  }, [hasDraft, id, navigation]);

  const handleLetGo = useCallback(async () => {
    if (!hasDraft) {
      onLetGo(id);

      return;
    }

    const isSure = await confirm({
      action: 'Delete it',
      detail: 'It was never saved as a memory.',
      isDestructive: true,
      keep: 'Keep it',
      title: 'Delete what you added?',
    });

    if (!isSure) {
      return;
    }

    useStretch.getState().actions.discardDraft(id);
    onLetGo(id);
  }, [hasDraft, id, onLetGo]);

  return (
    <NoteCard
      actions={[
        { onPress: handleFinish, title: 'Finish it' },
        { onPress: handleLetGo, title: 'Let it go' },
      ]}
      text={getEntryText(entry, prefersEasier) ?? ''}
      title={hasDraft ? draftTitle : 'Yesterday’s is still open'}
    />
  );
};
