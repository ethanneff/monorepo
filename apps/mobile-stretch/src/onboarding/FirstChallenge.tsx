import { usePreventRemove } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { FirstFeeling } from './FirstFeeling';
import { FirstMemory } from './FirstMemory';
import { findFirstEntry } from './firsts';
import { FirstTry } from './FirstTry';

/** One minute of Stretch: a challenge, how it felt, and the first memory. */
export const FirstChallengeScreen = () => {
  const navigation = useAppNavigation();
  const entry = useStretch(({ entries }) => findFirstEntry(entries));
  const [isAsking, setIsAsking] = useState(false);
  const isDone = entry?.status === 'done';

  const handleDone = useCallback(() => {
    setIsAsking(true);
  }, []);

  // Back from the question leads to the challenge, not to the step before.
  usePreventRemove(isAsking && !isDone, ({ data: { action } }) => {
    if (action.type === 'GO_BACK' || action.type === 'POP') {
      setIsAsking(false);
    } else {
      navigation.dispatch(action);
    }
  });

  if (isDone) {
    return <FirstMemory entry={entry} />;
  }

  return entry && isAsking ? (
    <FirstFeeling entry={entry} />
  ) : (
    <FirstTry
      entry={entry}
      onDone={handleDone}
    />
  );
};
