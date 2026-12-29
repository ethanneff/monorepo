import { useCallback, useState } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { getLeftOpen } from './getLeftOpen';
import { LeftOpenCard } from './LeftOpenCard';

/** At most one thing besides the challenge: what was left open, or a recap. */
export const Invitation = ({ time }: { readonly time: number }) => {
  const navigation = useAppNavigation();
  const drafts = useStretch((state) => state.drafts);
  const entries = useStretch((state) => state.entries);
  const week = useStretch((state) => selectRecapDue(state, time));
  const [letGo, setLetGo] = useState<string>();
  const leftOpen = getLeftOpen({ drafts, entries }, time);

  const handleRecap = useCallback(() => {
    if (week) {
      navigation.navigate('Recap', { week });
    }
  }, [navigation, week]);

  if (leftOpen && leftOpen.entry.id !== letGo) {
    return (
      <LeftOpenCard
        entry={leftOpen.entry}
        hasDraft={leftOpen.hasDraft}
        onLetGo={setLetGo}
      />
    );
  }

  return week ? (
    <ListRow
      detail="Look back at what you saved"
      icon={icons.recap}
      onPress={handleRecap}
      title="Your week is ready"
    />
  ) : null;
};
