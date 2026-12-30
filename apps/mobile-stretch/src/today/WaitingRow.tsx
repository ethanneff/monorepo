import { useCallback } from 'react';
import { getVersion, needsEasier } from '@/challenges/version';
import { useAppNavigation } from '@/navigation/routes';
import { type WaitingDay } from '@/plus/getWaitingDay';
import { useStretch } from '@/store/store';
import { icons } from '@/ui/icons';
import { PlusRow } from '@/ui/PlusRow';
import { describeMinutes } from '@/words';

/** The next day of a journey after its free ones, which opens with Oddquest+. */
export const WaitingRow = ({ waiting }: { readonly waiting: WaitingDay }) => {
  const navigation = useAppNavigation();
  const hard = useStretch(({ choices }) => choices.hard);
  const { challenge, day, title } = waiting;
  const time = describeMinutes(
    getVersion(challenge, needsEasier(challenge, hard)),
  );

  const handlePress = useCallback(() => {
    navigation.navigate('Offer', { feature: 'journeys', trigger: 'feature' });
  }, [navigation]);

  return (
    <PlusRow
      detail={`Something ${challenge.category}, ${time}. It’s waiting for you.`}
      icon={icons.journeys}
      onPress={handlePress}
      title={`Day ${day} of ${title}`}
    />
  );
};
