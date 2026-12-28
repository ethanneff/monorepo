import { useCallback } from 'react';
import { getChallenge } from '@/challenges/library';
import { useAppNavigation } from '@/navigation/routes';
import { getEntryText } from '@/store/entries';
import { getPhotoUri } from '@/store/photos';
import { type Entry } from '@/types';
import { MemoryRow } from '@/ui/MemoryRow';

/** A saved day that opens its memory. */
export const EntryRow = ({ entry }: { readonly entry: Entry }) => {
  const { challengeId, day, id, note, photo } = entry;
  const navigation = useAppNavigation();
  const challenge = getChallenge(challengeId);

  const handleOpen = useCallback(() => {
    navigation.navigate('Memory', { entryId: id });
  }, [id, navigation]);

  return challenge ? (
    <MemoryRow
      category={challenge.category}
      challenge={getEntryText(entry) ?? challenge.text}
      day={day}
      note={note}
      onPress={handleOpen}
      photoUri={photo ? getPhotoUri(photo) : undefined}
    />
  ) : null;
};
