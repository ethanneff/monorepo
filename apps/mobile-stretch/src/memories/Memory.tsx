import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { now } from '@/clock';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { findEntry } from '@/store/entries';
import { findDraftNote } from '@/store/findDraftNote';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { EmptyState } from '@/ui/EmptyState';
import { formatDay } from '@/ui/formatDay';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { usePageProblem } from '@/ui/usePageProblem';
import { Words } from '@/ui/Words';
import { deleteMemory } from './editMemory';
import { getMemoryText } from './getMemoryText';
import { joinDate } from './joinDate';
import { MemoryFacts } from './MemoryFacts';
import { MemoryPhoto } from './MemoryPhoto';
import { NoteEditor } from './NoteEditor';
import { PhotoActions } from './PhotoActions';

/** By now a screen reader has reached the page before, which cuts off its words. */
const PAGE_CLOSED_MS = 1000;

const sayDeleted = () => {
  AccessibilityInfo.announceForAccessibilityWithOptions('Memory deleted', {
    queue: true,
  });
};

export const MemoryScreen = ({ route }: ScreenProperties<'Memory'>) => {
  const { entryId } = route.params;
  const navigation = useAppNavigation();
  const entry = useStretch((state) => findEntry(state, entryId));
  const draft = useStretch((state) => findDraftNote(state, entryId));
  const [isEditing, setIsEditing] = useState(draft !== undefined);
  const { problem, showProblem } = usePageProblem<'notDeleted'>();
  const [edited, setEdited] = useState<'left' | 'saved'>();

  const handleEdit = useCallback(() => {
    setIsEditing(true);
  }, []);

  const handleClose = useCallback((isSaved: boolean) => {
    setIsEditing(false);
    setEdited(isSaved ? 'saved' : 'left');
  }, []);

  const isToday =
    entry?.day === getDay(now()) &&
    (entry.source === 'daily' || entry.source === 'journey');

  const journeyNote =
    entry?.source === 'journey' ? ' Your journey stays where it is.' : '';

  const handleDelete = useCallback(async () => {
    const isSure = await confirm({
      action: 'Delete',
      detail: isToday
        ? 'Its note and photo are deleted for good. Today’s challenge opens again, and the day counts once you finish it.'
        : `Its note and photo are deleted for good, and the day no longer counts.${journeyNote}`,
      isDestructive: true,
      keep: 'Keep memory',
      title: 'Delete this memory?',
    });

    if (!isSure) {
      return;
    }

    if (deleteMemory(entryId) === 'failed') {
      showProblem('notDeleted');

      return;
    }

    navigation.goBack();
    setTimeout(sayDeleted, PAGE_CLOSED_MS);
  }, [entryId, isToday, journeyNote, navigation, showProblem]);

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  if (!entry || !isFinished(entry)) {
    return (
      <Page>
        <EmptyState
          action={{ onPress: handleBack, title: 'Go back' }}
          detail="It was deleted, here or on another phone."
          icon={icons.missing}
          title="This memory is gone"
        />
      </Page>
    );
  }

  if (isEditing) {
    return (
      <NoteEditor
        draft={draft}
        entry={entry}
        onClose={handleClose}
      />
    );
  }

  const { day, note, photo } = entry;
  const title = joinDate(formatDay(day));

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleEdit}
          title={note ? 'Edit note' : 'Add a note'}
        />
      }
      isNew={edited !== undefined}
      spokenTitle={edited === 'saved' ? `${title}. Note saved` : undefined}
      title={title}
    >
      {edited === 'saved' ? <Notice text="Note saved" /> : null}
      {photo ? <MemoryPhoto name={photo} /> : null}
      <View gap={spacing.$12}>
        <Words
          size="section"
          title={getMemoryText(entry)}
        />
        {note ? <Words title={note} /> : null}
      </View>
      <MemoryFacts entry={entry} />
      <View>
        <PhotoActions entry={entry} />
        <ListRow
          icon={icons.delete}
          isDestructive
          onPress={handleDelete}
          title="Delete this memory"
        />
      </View>
      {problem ? (
        <Notice
          text="Your phone couldn’t delete this memory. Check that it has free space, then try again."
          tone="error"
        />
      ) : null}
    </Page>
  );
};
