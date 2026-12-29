import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useEffect } from 'react';
import { tryToSync } from '@/data/account';
import { useAccount } from '@/data/status';
import { useAppNavigation } from '@/navigation/routes';
import { selectUnsent } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { EmptyState } from '@/ui/EmptyState';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Page } from '@/ui/Page';
import { SyncState } from './SyncState';
import { WhatIsKept } from './WhatIsKept';

export const AccountScreen = () => {
  const navigation = useAppNavigation();
  const { email, state } = useAccount();
  const unsent = useStretch((stretch) => selectUnsent(stretch).length);

  useEffect(() => {
    void tryToSync();
  }, []);

  const handleSignIn = useCallback(() => {
    navigation.replace('SignIn');
  }, [navigation]);

  const handleSignOut = useCallback(() => {
    navigation.navigate('SignOut');
  }, [navigation]);

  const handleDelete = useCallback(() => {
    navigation.navigate('DeleteAccount');
  }, [navigation]);

  if (state !== 'signedIn') {
    return (
      <Page>
        <EmptyState
          action={{ onPress: handleSignIn, title: 'Sign in' }}
          detail="Sign in to back up your days and see them on your next phone."
          icon={icons.account}
          title="You’re not signed in"
        />
      </Page>
    );
  }

  return (
    <Page
      lead={email}
      title="You’re signed in"
    >
      <SyncState unsent={unsent} />
      <WhatIsKept />
      <View gap={spacing.$4}>
        <ListRow
          icon={icons.signOut}
          onPress={handleSignOut}
          title="Sign out"
        />
        <ListRow
          icon={icons.delete}
          isDestructive
          onPress={handleDelete}
          title="Delete account"
        />
      </View>
    </Page>
  );
};
