import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { UpdateNote } from '@/update/UpdateNote';

type Properties = {
  /** False while something else needs the place. */
  readonly isFree: boolean;
  readonly time: number;
};

/** The recap of a week once it is ready, or else an update. */
export const Invitation = ({ isFree, time }: Properties) => {
  const navigation = useAppNavigation();
  const week = useStretch((state) => selectRecapDue(state, time));

  const handleRecap = useCallback(() => {
    if (week) {
      navigation.navigate('Recap', { week });
    }
  }, [navigation, week]);

  if (!isFree) return null;

  return week ? (
    <ListRow
      detail="Look back at what you saved"
      icon={icons.recap}
      onPress={handleRecap}
      title="Your week is ready"
    />
  ) : (
    <UpdateNote />
  );
};
