import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { useNewVersion } from '@/update/update';
import { UpdateNote } from '@/update/UpdateNote';
import { ReminderRow } from './ReminderRow';

type Properties = {
  /** False while something else needs the place. Only a recap still comes then. */
  readonly isFree: boolean;
  /** Above the challenge it needs a free place, and otherwise it comes below. */
  readonly place?: 'above' | 'below';
  readonly time: number;
};

/**
The recap of a week once it is ready, or else an update, or else a reminder that
the phone did not take. An update can be put off, so the reminder's turn comes.
*/
export const Invitation = ({ isFree, place, time }: Properties) => {
  const navigation = useAppNavigation();
  const week = useStretch((state) => selectRecapDue(state, time));
  const update = useNewVersion();

  const handleRecap = useCallback(() => {
    if (week) {
      navigation.navigate('Recap', { week });
    }
  }, [navigation, week]);

  if (place && isFree !== (place === 'above')) return null;

  if (week) {
    return (
      <ListRow
        detail="Look back at what you saved"
        icon={icons.recap}
        onPress={handleRecap}
        title="Your week is ready"
      />
    );
  }

  if (!isFree) return null;

  return update ? <UpdateNote update={update} /> : <ReminderRow />;
};
