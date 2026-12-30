import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { ActionButton } from '@/ui/ActionButton';
import { words } from '@/words';

type Properties = {
  readonly isRestoring: boolean;
  readonly isSignedIn: boolean;
  readonly onRestore: () => void;
};

/** For someone who used Oddquest before: their days, and the plan they paid for. */
export const Returning = ({
  isRestoring,
  isSignedIn,
  onRestore,
}: Properties) => {
  const navigation = useAppNavigation();

  const handleAccount = useCallback(() => {
    navigation.navigate(isSignedIn ? 'Account' : 'SignIn');
  }, [isSignedIn, navigation]);

  return (
    <View
      columnGap={spacing.$16}
      flexDirection="row"
      flexWrap="wrap"
      justifyContent="space-evenly"
    >
      <ActionButton
        kind="quiet"
        onPress={handleAccount}
        title={isSignedIn ? 'Your account' : 'Sign in'}
      />
      <ActionButton
        kind="quiet"
        loading={isRestoring}
        onPress={onRestore}
        title={words.restore}
      />
    </View>
  );
};
