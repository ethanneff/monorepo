import { View } from '@shared/components';
import { getLocal } from '@shared/time';
import { useCallback, useState } from 'react';
import { signOut, tryToSync } from '@/data/account';
import { supabase } from '@/data/client';
import { useAccount } from '@/data/status';
import { useAppNavigation } from '@/navigation/routes';
import { BigButton } from '@/ui/BigButton';
import { confirm } from '@/ui/confirm';
import { formatClock } from '@/ui/format';
import { Panel } from '@/ui/Panel';
import { Words } from '@/ui/Words';
import { useTask } from './useTask';

const sayStatus = ({
  isSyncing,
  problem,
  syncedAt,
}: Pick<
  ReturnType<typeof useAccount>,
  'isSyncing' | 'problem' | 'syncedAt'
>): string => {
  if (isSyncing) {
    return 'Backing up…';
  }

  if (problem === 'offline') {
    return 'No connection. It backs up by itself once you’re online.';
  }

  if (problem === 'failed') {
    return 'The last backup didn’t work. Your days are safe on this phone.';
  }

  return syncedAt === undefined
    ? 'Not backed up yet.'
    : `Backed up at ${formatClock(getLocal(syncedAt))}.`;
};

/** Signing in, how the backup stands, and signing out. */
export const Account = () => {
  const navigation = useAppNavigation();
  const account = useAccount();
  const { isBusy, problem, run } = useTask();
  const [isUnsent, setIsUnsent] = useState(false);

  const signIn = useCallback(() => {
    navigation.navigate('SignIn');
  }, [navigation]);
  const backUp = useCallback(() => {
    void tryToSync();
  }, []);
  const leave = useCallback(() => {
    run(async () => {
      if ((await signOut()) === 'unsent') {
        setIsUnsent(true);

        return;
      }

      navigation.reset({ routes: [{ name: 'FirstVisit' }] });
    });
  }, [navigation, run]);
  const ask = useCallback(() => {
    confirm({
      no: 'Stay',
      text: 'Your days stay in your account. This phone starts empty.',
      title: 'Sign out?',
      yes: { label: 'Sign out', onPress: leave },
    });
  }, [leave]);

  // A build without the server's keys can't sign anyone in.
  if (!supabase) {
    return null;
  }

  if (account.state !== 'signedIn') {
    return (
      <Panel
        action="Sign in"
        detail={
          account.state === 'ended'
            ? `Sign in again as ${account.email ?? 'before'} to go on with the backup.`
            : 'Your days are only on this phone. Sign in to keep them safe.'
        }
        onPress={signIn}
        title="Backup"
        tone="chart3"
      />
    );
  }

  return (
    <View gap={10}>
      <Panel
        detail={sayStatus(account)}
        title={account.email ?? 'Signed in'}
      />
      {account.problem === undefined ? null : (
        <BigButton
          label="Back up now"
          onPress={backUp}
          small
          tone="line"
        />
      )}
      {isUnsent ? (
        <Words
          title="Some changes aren’t in your account yet. Sign out once you’re online, or they would be lost."
          variant="note"
        />
      ) : null}
      {problem === undefined ? null : (
        <Words
          title={problem}
          variant="note"
        />
      )}
      <BigButton
        disabled={isBusy}
        label={isBusy ? 'Signing out…' : 'Sign out'}
        onPress={ask}
        small
        tone="line"
      />
    </View>
  );
};
