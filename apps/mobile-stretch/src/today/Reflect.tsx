import { CommonActions } from '@react-navigation/native';
import { notificationAsync, NotificationFeedbackType } from 'expo-haptics';
import { Fragment, useCallback, useMemo, useRef, useState } from 'react';
import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { findDraft, findEntry } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Field } from '@/ui/Field';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { RatingScale } from '@/ui/RatingScale';
import { finishEntry } from './finishEntry';
import { GoneChallenge } from './GoneChallenge';
import { PhotoField } from './PhotoField';
import { usePhoto } from './usePhoto';

const getArrival = (id: string) => {
  const state = useStretch.getState();
  const entry = findEntry(state, id);

  return {
    challenge: entry && getChallenge(entry.challengeId),
    draft: findDraft(state, id)?.note ?? '',
    isOpen: entry?.status === 'active',
    question:
      entry?.day === getDay(now())
        ? 'Did today feel longer?'
        : 'Did that day feel longer?',
  };
};

const buzz = async () => {
  try {
    await notificationAsync(NotificationFeedbackType.Success);
  } catch {
    // A phone that can't buzz has lost nothing.
  }
};

export const ReflectScreen = ({ route }: ScreenProperties<'Reflect'>) => {
  type Problem = 'missing' | 'notSaved' | 'photoFailed';
  const { entryId } = route.params;
  const navigation = useAppNavigation();
  // As it was on arrival, so finishing it doesn't change the screen on its way out.
  const { challenge, draft, isOpen, question } = useMemo(
    () => getArrival(entryId),
    [entryId],
  );
  const [longer, setLonger] = useState<Rating>();
  const [note, setNote] = useState(draft);
  const [problem, setProblem] = useState<Problem>();
  const { uri: photo, ...photoTools } = usePhoto();
  const isLeavingRef = useRef(false);

  const handleNote = useCallback(
    (text: string) => {
      setNote(text);
      useStretch.getState().actions.saveDraft(entryId, { note: text });
    },
    [entryId],
  );

  const save = useCallback(
    (keptPhoto: string | undefined) => {
      // A second quick tap comes before the screen changes.
      if (isLeavingRef.current) {
        return;
      }

      const result = finishEntry(entryId, { longer, note, photo: keptPhoto });

      if (
        result === 'missing' ||
        result === 'notSaved' ||
        result === 'photoFailed'
      ) {
        setProblem(result);

        return;
      }

      // Another phone can have finished it while this was open. The day is then
      // saved all the same.
      isLeavingRef.current = true;
      void buzz();
      // Going back from the reward leads to Today, not to a finished form.
      navigation.dispatch((state) =>
        CommonActions.reset({
          ...state,
          index: 1,
          routes: [
            state.routes[0],
            { name: 'Reward', params: { entryId } },
          ] as typeof state.routes,
        }),
      );
    },
    [entryId, longer, navigation, note],
  );

  const handleSave = useCallback(() => {
    save(photo);
  }, [photo, save]);

  const handleSaveWithoutPhoto = useCallback(() => {
    save(undefined);
  }, [save]);

  if (!isOpen || problem === 'missing') {
    return <GoneChallenge />;
  }

  return (
    <Page
      footer={
        <Fragment>
          {problem === 'notSaved' ? (
            <Notice
              text="Your phone couldn’t save this. Everything you wrote is still here."
              tone="error"
            />
          ) : null}
          {problem === 'photoFailed' ? (
            <Notice
              action={{
                onPress: handleSaveWithoutPhoto,
                title: 'Save it without the photo',
              }}
              text="Your phone couldn’t keep the photo. Everything else is still here."
              tone="error"
            />
          ) : null}
          <ActionButton
            onPress={handleSave}
            title={problem ? 'Try again' : 'Save this day'}
          />
        </Fragment>
      }
      lead={challenge?.text}
      title={question}
    >
      <RatingScale
        accessibilityLabel={question}
        high="Much longer"
        low="It flew by"
        onChange={setLonger}
        value={longer}
      />
      <Field
        defaultValue={draft}
        kind="note"
        label="Add a note, if you like"
        onChange={handleNote}
        placeholder="What do you want to remember?"
      />
      <PhotoField
        choose={photoTools.choose}
        problem={photoTools.problem}
        remove={photoTools.remove}
        take={photoTools.take}
        uri={photo}
      />
    </Page>
  );
};
