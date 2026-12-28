import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { getChallenge } from '@/challenges/library';
import { useAppNavigation } from '@/navigation/routes';
import { type Entry } from '@/types';
import { ListRow } from '@/ui/ListRow';
import { SectionTitle } from '@/ui/SectionTitle';

type Properties = { readonly entries: Entry[] };

/** The extras someone took today: to go on with, or done. */
export const ExtrasToday = ({ entries }: Properties) => {
  const navigation = useAppNavigation();
  const shown = entries.filter(({ deletedAt }) => deletedAt === undefined);

  const open = useCallback(
    ({ id, status }: Entry) =>
      () => {
        navigation.navigate(status === 'done' ? 'Memory' : 'Challenge', {
          entryId: id,
        });
      },
    [navigation],
  );

  return shown.length === 0 ? null : (
    <View gap={spacing.$4}>
      <SectionTitle title="Your extras today" />
      {shown.map((entry) => (
        <ListRow
          detail={entry.status === 'done' ? 'Done' : 'Waiting for you'}
          icon={
            entry.status === 'done' ? 'check-circle' : 'play-circle-outline'
          }
          key={entry.id}
          onPress={open(entry)}
          title={getChallenge(entry.challengeId)?.text ?? ''}
        />
      ))}
    </View>
  );
};
