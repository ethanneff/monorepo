import { useCallback } from 'react';
import { now } from '@/clock';
import { tryToSync } from '@/data/account';
import { useAccount } from '@/data/status';
import { formatTime } from '@/reminders/formatTime';
import { count } from '@/today/count';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';

const formatWhen = (time: number): string => {
  if (now() - time < 60_000) {
    return 'Just now';
  }

  const date = new Date(time);

  return `At ${formatTime({ hour: date.getHours(), minute: date.getMinutes() })}`;
};

const getWaiting = (unsent: number): string =>
  unsent === 0
    ? 'Your days are safe on this phone.'
    : `Safe on this phone, and waiting to be backed up: ${count(unsent, 'change')}.`;

/** Whether the backup is up to date, and what to do when it isn't. */
export const SyncState = ({ unsent }: { readonly unsent: number }) => {
  const { isSyncing, problem, syncedAt } = useAccount();

  const handleRetry = useCallback(() => {
    void tryToSync();
  }, []);

  if (!isSyncing && problem) {
    return (
      <Notice
        action={{ onPress: handleRetry, title: 'Try again' }}
        text={
          problem === 'offline'
            ? `You’re offline. ${getWaiting(unsent)}`
            : `We couldn’t reach your backup. ${getWaiting(unsent)}`
        }
        tone={problem === 'offline' ? 'offline' : 'error'}
      />
    );
  }

  return (
    <ListRow
      detail={
        isSyncing || syncedAt === undefined ? undefined : formatWhen(syncedAt)
      }
      icon="cloud-check-outline"
      title={isSyncing || syncedAt === undefined ? 'Backing up…' : 'Backed up'}
    />
  );
};
