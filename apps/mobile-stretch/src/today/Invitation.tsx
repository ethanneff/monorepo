import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';

type Properties = {
  /** False while something else needs the place. */
  readonly mayRecap: boolean;
  readonly time: number;
};

/** The recap of a week, once it is ready. */
export const Invitation = ({ mayRecap, time }: Properties) => {
  const navigation = useAppNavigation();
  const week = useStretch((state) => selectRecapDue(state, time));

  const handleRecap = useCallback(() => {
    if (week) {
      navigation.navigate('Recap', { week });
    }
  }, [navigation, week]);

  return week && mayRecap ? (
    <ListRow
      detail="Look back at what you saved"
      icon={icons.recap}
      onPress={handleRecap}
      title="Your week is ready"
    />
  ) : null;
};
