import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { ActionButton } from '@/ui/ActionButton';
import { EmptyState } from '@/ui/EmptyState';
import { icons } from '@/ui/icons';
import { Page } from '@/ui/Page';

/** For a link to a challenge that was swapped, finished, or deleted. */
export const GoneChallenge = () => {
  const navigation = useAppNavigation();

  const handleBack = useCallback(() => {
    navigation.navigate('Tabs', { screen: 'Today' }, { pop: true });
  }, [navigation]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleBack}
          title="Back to today"
        />
      }
    >
      <EmptyState
        detail="It was finished or swapped. Today’s is waiting for you."
        icon={icons.gone}
        title="This challenge isn’t open any more"
      />
    </Page>
  );
};
