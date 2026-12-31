import { usePreventRemove } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { findDraft } from '@/store/entries';
import { useStretch } from '@/store/store';
import { FirstFeeling } from './FirstFeeling';
import { FirstMemory } from './FirstMemory';
import { findFirstEntry } from './firsts';
import { FirstTry } from './FirstTry';
import { useStep } from './useStep';

/** One minute of Oddquest: a challenge, how it felt, and the first memory. */
export const FirstChallengeScreen = () => {
  const navigation = useAppNavigation();
  const moveOn = useStep('challenge');
  const entry = useStretch(({ entries }) => findFirstEntry(entries));
  const wasAsked = useStretch(
    (state) => entry !== undefined && findDraft(state, entry.id) !== undefined,
  );
  const [isReading, setIsReading] = useState(false);
  // The question is open while its draft exists, also after the app closed.
  const isAsking = wasAsked && !isReading;
  const isDone = entry?.status === 'done';

  const handleDone = useCallback(() => {
    if (!entry) {
      return;
    }

    // This keeps an answer from before someone went back.
    useStretch.getState().actions.saveDraft(entry.id, {});
    setIsReading(false);
  }, [entry]);

  // Back from the question leads to the challenge, not to the step before.
  usePreventRemove(isAsking && !isDone, ({ data: { action } }) => {
    if (entry && (action.type === 'GO_BACK' || action.type === 'POP')) {
      setIsReading(true);
    } else {
      navigation.dispatch(action);
    }
  });

  if (isDone) {
    return (
      <FirstMemory
        entry={entry}
        onContinue={moveOn}
      />
    );
  }

  return entry && isAsking ? (
    <FirstFeeling entry={entry} />
  ) : (
    <FirstTry
      entry={entry}
      isNew={isReading}
      onDone={handleDone}
    />
  );
};
