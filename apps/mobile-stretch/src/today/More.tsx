import { View } from '@shared/components';
import { spacing } from '@shared/utils';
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
    navigation.navigate('Offer', { feature: 'extras', trigger: 'feature' });
  }, [navigation]);

  return (
    <View gap={spacing.$8}>
      <SectionTitle title="If you want more" />
      {isPlus ? (
        <ListRow
          detail="Up to three a day, by kind or by time"
          icon="plus-circle-outline"
          onPress={handleExtras}
          title="Extra challenges"
        />
      ) : null}
      <ListRow
        detail={
          isPlus
            ? '30 days that build on each other'
            : 'Try the first three days of one'
        }
        icon="map-marker-path"
        onPress={handleJourneys}
        title="Journeys"
      />
      {isPlus ? null : (
        <PlusRow
          detail="Up to three more challenges a day, by kind or by time"
          icon="plus-circle-outline"
          onPress={handleOffer}
          title="Extra challenges"
        />
      )}
    </View>
  );
};
