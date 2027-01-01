import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { PlusRow } from '@/ui/PlusRow';
import { SectionTitle } from '@/ui/SectionTitle';
import { describeJourneys } from './describeJourneys';
import { useWaiting } from './useWaiting';
import { WaitingRow } from './WaitingRow';

type Properties = {
  /** While today's challenge is still to do. */
  readonly isOpen?: boolean;
  readonly isPlus: boolean;
  /** Which day of a journey today's open challenge is. */
  readonly journeyLine?: string;
};

/** What else there is to do today. */
export const More = ({ isOpen = false, isPlus, journeyLine }: Properties) => {
  const navigation = useAppNavigation();
  const waiting = useWaiting(isPlus);
  const journeys = useStretch((state) => describeJourneys(state, isPlus));

  const handleExtras = useCallback(() => {
    navigation.navigate('Extras');
  }, [navigation]);

  const handleJourneys = useCallback(() => {
    navigation.navigate('Journeys');
  }, [navigation]);

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { feature: 'extras', trigger: 'feature' });
  }, [navigation]);

  // Someone on the free plan is not asked for more before they are done.
  if (isOpen && !isPlus) return null;

  // One row at most is about Oddquest+: their own journey, if it waits.
  const paid = waiting ? (
    <WaitingRow waiting={waiting} />
  ) : (
    <PlusRow
      detail="Up to three more challenges a day, by kind or by time"
      icon={icons.extras}
      onPress={handleOffer}
      title="Extra challenges"
    />
  );

  return (
    <View gap={spacing.$8}>
      <SectionTitle title="If you want more" />
      {isPlus ? (
        <ListRow
          detail="Up to three a day, by kind or by time"
          icon={icons.extras}
          onPress={handleExtras}
          title="Extra challenges"
        />
      ) : null}
      <ListRow
        detail={journeyLine ? 'See yours, and the other two' : journeys}
        icon={icons.journeys}
        onPress={handleJourneys}
        title="Journeys"
      />
      {isPlus ? null : paid}
    </View>
  );
};
