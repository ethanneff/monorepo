import { View } from '@shared/components';
import { Fragment, useCallback, useRef, useState } from 'react';
import { AccessibilityInfo, Linking } from 'react-native';
import { type Entry } from '@/types';
import { confirm } from '@/ui/confirm';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { addPhoto, dropPhoto } from './editMemory';
import { type PhotoSource, pickPhoto } from './pickPhoto';

const problems = {
  camera: 'The camera didn’t open. You can choose a photo instead.',
  cameraDenied: 'Stretch isn’t allowed to use the camera.',
  library: 'Your photos didn’t open. Try once more.',
  notKept: 'That photo could not be kept. Try another one.',
};

const handleSettings = () => {
  void Linking.openSettings();
};

/** Adds a photo to a memory, or removes the one it has. */
export const PhotoActions = ({ entry }: { readonly entry: Entry }) => {
  const { id, photo } = entry;
  const [problem, setProblem] = useState<keyof typeof problems>();

  const isPickingRef = useRef(false);

  const finish = useCallback(() => {
    isPickingRef.current = false;
  }, []);

  const add = useCallback(
    async (source: PhotoSource) => {
      // A second quick tap would open the picker twice.
      if (isPickingRef.current) return;

      isPickingRef.current = true;
      setProblem(undefined);

      const picked = await pickPhoto(source);

      finish();

      if (picked.status === 'done') {
        if (addPhoto(id, picked.uri) === 'failed') {
          setProblem('notKept');
        } else {
          AccessibilityInfo.announceForAccessibility('Photo added');
        }
      } else if (picked.status !== 'cancelled') {
        setProblem(picked.status);
      }
    },
    [finish, id],
  );

  const handleCamera = useCallback(() => {
    void add('camera');
  }, [add]);

  const handleLibrary = useCallback(() => {
    void add('library');
  }, [add]);

  const handleRemove = useCallback(async () => {
    const isSure = await confirm({
      action: 'Remove',
      detail:
        'It is deleted from Stretch. A copy in your phone’s photos stays there.',
      isDestructive: true,
      keep: 'Keep photo',
      title: 'Remove this photo?',
    });

    if (isSure) {
      dropPhoto(id);
      AccessibilityInfo.announceForAccessibility('Photo removed');
    }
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
