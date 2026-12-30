import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { getLeftOpen } from './getLeftOpen';
import { LeftOpenCard } from './LeftOpenCard';

type Properties = {
  /** False while something else needs the place. What was left open still comes. */
  readonly mayRecap?: boolean;
  readonly time: number;
};

/** At most one thing besides the challenge: what was left open, or a recap. */
export const Invitation = ({ mayRecap = true, time }: Properties) => {
  const navigation = useAppNavigation();
  const drafts = useStretch((state) => state.drafts);
  const entries = useStretch((state) => state.entries);
  const week = useStretch((state) => selectRecapDue(state, time));
  const leftOpen = getLeftOpen({ drafts, entries }, time);

  const handleRecap = useCallback(() => {
    if (week) {
      navigation.navigate('Recap', { week });
    }
  }, [navigation, week]);

  if (leftOpen) {
    return (
      <LeftOpenCard
        entry={leftOpen.entry}
        hasDraft={leftOpen.hasDraft}
      />
    );
  }

  return week && mayRecap ? (
    <ListRow
      detail="Look back at what you saved"
      icon={icons.recap}
      onPress={handleRecap}
      title="Your week is ready"
    />
  ) : null;
};
