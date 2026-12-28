import { memo, useCallback } from 'react';
import { getChallenge } from '@/challenges/library';
import { useAppNavigation } from '@/navigation/routes';
import { getPhotoUri } from '@/store/photos';
import { type Entry } from '@/types';
import { MemoryRow } from '@/ui/MemoryRow';

type Properties = { readonly entry: Entry };

const Item = ({ entry }: Properties) => {
  const { challengeId, day, id, note, photo } = entry;
  const navigation = useAppNavigation();
  const challenge = getChallenge(challengeId);

  const handlePress = useCallback(() => {
    navigation.navigate('Memory', { entryId: id });
  }, [id, navigation]);

  return (
    <MemoryRow
      category={challenge?.category ?? 'reflective'}
      challenge={
        challenge?.text ?? 'A challenge from another version of Stretch'
      }
      day={day}
      note={note}
      onPress={handlePress}
      photoUri={photo ? getPhotoUri(photo) : undefined}
    />
  );
};

/** A memory in a list. It opens the whole memory. */
export const MemoryItem = memo(Item);
