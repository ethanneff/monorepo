import { View } from '@shared/components';
import { Fragment, useCallback } from 'react';
import { AccessibilityInfo, Linking } from 'react-native';
import { type Entry } from '@/types';
import { confirm } from '@/ui/confirm';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { usePageProblem } from '@/ui/usePageProblem';
import { addPhoto, dropPhoto } from './editMemory';
import { pickerProblems, REMOVAL, usePicker } from './usePicker';

const problems = {
  ...pickerProblems,
  notKept:
    'Your phone couldn’t keep that photo. Check that it has free space, or try another one.',
  notRemoved:
    'Your phone couldn’t remove the photo. Check that it has free space, then try again.',
};

const handleSettings = () => {
  void Linking.openSettings();
};

/** Adds a photo to a memory, or removes the one it has. */
export const PhotoActions = ({ entry }: { readonly entry: Entry }) => {
  const { id, photo } = entry;
  const {
    clearProblem,
    problem: failure,
    showProblem,
  } = usePageProblem<'notKept' | 'notRemoved'>();

  const handlePicked = useCallback(
    (uri: string) => {
      if (addPhoto(id, uri) === 'failed') {
        showProblem('notKept');

        return;
      }

      clearProblem();
      AccessibilityInfo.announceForAccessibility('Photo added');
    },
    [clearProblem, id, showProblem],
  );

  const {
    choose: handleLibrary,
    problem: pickerProblem,
    take: handleCamera,
  } = usePicker(handlePicked, id);
  const problem = pickerProblem ?? failure;

  const handleRemove = useCallback(async () => {
    const isSure = await confirm({
      action: 'Remove',
      detail: REMOVAL,
      isDestructive: true,
      keep: 'Keep photo',
      title: 'Remove this photo?',
    });

    if (!isSure) {
      return;
    }

    if (dropPhoto(id) === 'failed') {
      showProblem('notRemoved');

      return;
    }

    clearProblem();
    AccessibilityInfo.announceForAccessibility('Photo removed');
  }, [clearProblem, id, showProblem]);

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
          icon={icons.photoRemoval}
          onPress={handleRemove}
          title="Remove photo"
        />
      ) : (
        <Fragment>
          <ListRow
            icon={icons.camera}
            onPress={handleCamera}
            title="Take a photo"
          />
          <ListRow
            icon={icons.photo}
            onPress={handleLibrary}
            title="Choose a photo"
          />
        </Fragment>
      )}
    </View>
  );
};
