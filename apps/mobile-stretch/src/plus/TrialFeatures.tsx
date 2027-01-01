import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { SectionTitle } from '@/ui/SectionTitle';
import { type TrialGains } from './getTrialGains';

/** What is open during the trial, for someone who hasn't tried all of it. */
export const TrialFeatures = ({
  gains: { extras, journeyDays },
}: {
  readonly gains: TrialGains;
}) => {
  const navigation = useAppNavigation();

  const handleExtras = useCallback(() => {
    navigation.navigate('Extras');
  }, [navigation]);

  const handleInsights = useCallback(() => {
    navigation.navigate('Insights');
  }, [navigation]);

  const handleJourneys = useCallback(() => {
    navigation.navigate('Journeys');
  }, [navigation]);

  return (
    <View gap={spacing.$4}>
      <SectionTitle title="Open to you now" />
      <ListRow
        detail="Up to three a day, on top of today’s"
        icon={icons.extras}
        onPress={handleExtras}
        title="Extra challenges"
        value={extras > 0 ? `${extras} done` : undefined}
      />
      <ListRow
        detail="30 days that build on each other"
        icon={icons.journeys}
        onPress={handleJourneys}
        title="Journeys"
        value={journeyDays > 0 ? `${journeyDays} done` : undefined}
      />
      <ListRow
        detail="Which days feel longest to you"
        icon={icons.insights}
        onPress={handleInsights}
        title="Insights"
      />
    </View>
  );
};
