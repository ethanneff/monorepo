import { View } from '@shared/components';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { ListRow } from '@/ui/ListRow';
import { PlusRow } from '@/ui/PlusRow';
import { SectionTitle } from '@/ui/SectionTitle';

/** What else there is to do once today is done. */
export const More = ({ isPlus }: { readonly isPlus: boolean }) => {
  const navigation = useAppNavigation();

  const handleExtras = useCallback(() => {
    navigation.navigate('Extras');
  }, [navigation]);

  const handleJourneys = useCallback(() => {
    navigation.navigate('Journeys');
  }, [navigation]);

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { trigger: 'feature' });
  }, [navigation]);

  if (!isPlus) {
    return (
      <PlusRow
        detail="Add up to three extra challenges a day, and take any 30-day journey."
        icon="plus-circle-outline"
        onPress={handleOffer}
        title="Want another today?"
      />
    );
  }

  return (
    <View>
      <SectionTitle title="If you want more" />
      <ListRow
        detail="Up to three a day, by kind or by time"
        icon="plus-circle-outline"
        onPress={handleExtras}
        title="Extra challenges"
      />
      <ListRow
        detail="30 days that build on each other"
        icon="map-marker-path"
        onPress={handleJourneys}
        title="Journeys"
      />
    </View>
  );
};
