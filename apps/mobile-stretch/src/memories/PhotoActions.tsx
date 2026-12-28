import { View } from '@shared/components';
import { Fragment, useCallback, useState } from 'react';
import { AccessibilityInfo, Linking } from 'react-native';
import { type Entry } from '@/types';
import { confirm } from '@/ui/confirm';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { addPhoto, dropPhoto } from './editMemory';
import { pickerProblems, usePicker } from './usePicker';

const problems = {
  ...pickerProblems,
  notKept: 'That photo could not be kept. Try another one.',
};

const handleSettings = () => {
  void Linking.openSettings();
};

/** Adds a photo to a memory, or removes the one it has. */
export const PhotoActions = ({ entry }: { readonly entry: Entry }) => {
  const { id, photo } = entry;
  const [isNotKept, setIsNotKept] = useState(false);

  const handlePicked = useCallback(
    (uri: string) => {
      const hasFailed = addPhoto(id, uri) === 'failed';

      setIsNotKept(hasFailed);

      if (!hasFailed) {
        AccessibilityInfo.announceForAccessibility('Photo added');
      }
    },
    [id],
  );

  const {
    choose: handleLibrary,
    problem: pickerProblem,
    take: handleCamera,
  } = usePicker(handlePicked);
  const problem = pickerProblem ?? (isNotKept ? 'notKept' : undefined);

  const handleRemove = useCallback(async () => {
    const isSure = await confirm({
      action: 'Remove',
      detail:
        'It is deleted from Stretch. A copy in your phone’s photos stays there.',
      isDestructive: true,
      keep: 'Keep photo',
      title: 'Remove this photo?',
    });

    if (!isSure) {
      return;
    }

    dropPhoto(id);
    AccessibilityInfo.announceForAccessibility('Photo removed');
  }, [id]);

  return (
    <View>
      {problem ? (
        <Notice
          action={
            problem === 'cameraDenied'
              ? { onPress: handleSettings, title: 'Open Settings' }
              : undefined
          }
          text={problems[problem]}
          tone="error"
        />
      ) : null}
      {photo ? (
        <ListRow
          icon="image-remove-outline"
          onPress={handleRemove}
          title="Remove photo"
        />
      ) : (
        <Fragment>
          <ListRow
            icon="camera-outline"
            onPress={handleCamera}
            title="Take a photo"
          />
          <ListRow
            icon="image-outline"
            onPress={handleLibrary}
            title="Choose a photo"
          />
        </Fragment>
      )}
    </View>
  );
};
