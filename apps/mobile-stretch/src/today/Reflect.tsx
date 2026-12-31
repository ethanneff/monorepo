import { CommonActions } from '@react-navigation/native';
import { notificationAsync, NotificationFeedbackType } from 'expo-haptics';
import { useCallback, useMemo, useRef, useState } from 'react';
import { now } from '@/clock';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { canFinish, findDraft, findEntry, getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Field } from '@/ui/Field';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { RatingScale } from '@/ui/RatingScale';
import { usePageProblem } from '@/ui/usePageProblem';
import { finishEntry } from './finishEntry';
import { GoneChallenge } from './GoneChallenge';
import { PhotoField } from './PhotoField';
import { usePhoto } from './usePhoto';

const getArrival = (id: string) => {
  const state = useStretch.getState();
  const entry = findEntry(state, id);

  return {
    draft: findDraft(state, id) ?? {},
    isOpen: canFinish(state, id),
    question:
      entry?.source === 'errand' || entry?.day === getDay(now())
        ? 'Did today feel longer?'
        : 'Did that day feel longer?',
    text: entry && getEntryText(entry, state.choices.hard),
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
  const { entryId } = route.params;
  const navigation = useAppNavigation();
  // As it was on arrival, so finishing it doesn't change the screen on its way out.
  const { draft, isOpen, question, text } = useMemo(
    () => getArrival(entryId),
    [entryId],
  );
  const [longer, setLonger] = useState(draft.longer);
  const { hasProblem, problem, showProblem } = usePageProblem<
    'missing' | 'notSaved'
  >();
  const photo = usePhoto(entryId);
  const isLeavingRef = useRef(false);

  // Each answer is kept at once, so going back or closing the app loses nothing.
  const handleLonger = useCallback(
    (rating: Rating) => {
      setLonger(rating);
      useStretch.getState().actions.saveDraft(entryId, { longer: rating });
    },
    [entryId],
  );

  const handleNote = useCallback(
    (note: string) => {
      useStretch.getState().actions.saveDraft(entryId, { note });
    },
    [entryId],
  );

  const handleSave = useCallback(() => {
    // A second quick tap comes before the screen changes.
    if (isLeavingRef.current) {
      return;
    }

    const result = finishEntry(entryId);

    if (
      result === 'missing' ||
      result === 'notSaved' ||
      result === 'photoFailed'
    ) {
      showProblem(result === 'missing' ? 'missing' : 'notSaved');

      return;
    }

    // Another phone can have finished it while this was open. The day is then
    // saved all the same, with what was added here.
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
  }, [entryId, navigation, showProblem]);

  if (!isOpen || problem === 'missing') {
    return <GoneChallenge />;
  }

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleSave}
          title={hasProblem ? 'Try again' : 'Save this day'}
        />
      }
      lead={text}
      title={question}
    >
      <RatingScale
        accessibilityLabel={question}
        high="Much longer"
        low="It flew by"
        onChange={handleLonger}
        value={longer}
      />
      <Field
        defaultValue={draft.note}
        kind="note"
        label="Add a note, if you like"
        onChange={handleNote}
        placeholder="What do you want to remember?"
      />
      <PhotoField
        choose={photo.choose}
        problem={photo.problem}
        remove={photo.remove}
        take={photo.take}
        uri={photo.uri}
      />
      {problem === 'notSaved' ? (
        <Notice
          text="Your phone couldn’t save this. Everything you wrote is still here."
          tone="error"
        />
      ) : null}
    </Page>
  );
};
