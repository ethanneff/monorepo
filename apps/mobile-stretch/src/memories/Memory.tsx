import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { getChallenge } from '@/challenges/library';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { isFinished } from '@/rules/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { EmptyState } from '@/ui/EmptyState';
import { formatDay } from '@/ui/formatDay';
import { ListRow } from '@/ui/ListRow';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { deleteMemory } from './editMemory';
import { joinDate } from './joinDate';
import { MemoryFacts } from './MemoryFacts';
import { MemoryPhoto } from './MemoryPhoto';
import { NoteEditor } from './NoteEditor';
import { PhotoActions } from './PhotoActions';

const findDraft = (
  drafts: Record<string, string | undefined>,
  id: string,
): string | undefined => drafts[id];

const findEntry = (
  entries: Record<string, Entry | undefined>,
  id: string,
): Entry | undefined => entries[id];

export const MemoryScreen = ({ route }: ScreenProperties<'Memory'>) => {
  const { entryId } = route.params;
  const navigation = useAppNavigation();
  const entry = useStretch(({ entries }) => findEntry(entries, entryId));
  const draft = useStretch(({ drafts }) => findDraft(drafts, entryId));
  const [isEditing, setIsEditing] = useState(draft !== undefined);

  const handleEdit = useCallback(() => {
    setIsEditing(true);
  }, []);

  const handleClose = useCallback(() => {
    setIsEditing(false);
  }, []);

  const handleDelete = useCallback(async () => {
    const isSure = await confirm({
      action: 'Delete',
      detail:
        'Its note and photo are deleted for good, and the day no longer counts.',
      isDestructive: true,
      keep: 'Keep memory',
      title: 'Delete this memory?',
    });

    if (isSure) {
      deleteMemory(entryId);
      AccessibilityInfo.announceForAccessibility('Memory deleted');
      navigation.goBack();
    }
  }, [entryId, navigation]);

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  if (!entry || !isFinished(entry)) {
    return (
      <Page>
        <EmptyState
          action={{ onPress: handleBack, title: 'Go back' }}
          detail="It was deleted, here or on another phone."
          icon="image-off-outline"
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

  const { challengeId, day, note, photo } = entry;

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleEdit}
          title={note ? 'Edit note' : 'Add a note'}
        />
      }
      title={joinDate(formatDay(day))}
    >
      {photo ? <MemoryPhoto name={photo} /> : null}
      <View gap={spacing.$12}>
        <Words
          size="section"
          title={
            getChallenge(challengeId)?.text ??
            'A challenge from another version of Stretch'
          }
        />
        {note ? <Words title={note} /> : null}
      </View>
      <MemoryFacts entry={entry} />
      <View>
        <PhotoActions entry={entry} />
        <ListRow
          icon="trash-can-outline"
          isDestructive
          onPress={handleDelete}
          title="Delete this memory"
        />
      </View>
    </Page>
  );
};
