import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { SectionTitle } from '@/ui/SectionTitle';
import { TextAction } from '@/ui/TextAction';
import { putBack } from './putBack';

type Properties = { readonly entries: Entry[] };

/** The extras someone took today: to go on with, to put back, or done. */
export const ExtrasToday = ({ entries }: Properties) => {
  const navigation = useAppNavigation();
  const prefersEasier = useStretch((state) => state.prefersEasier);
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

  const giveBack = useCallback(
    (id: string) => () => {
      void putBack(id);
    },
    [],
  );

  return shown.length === 0 ? null : (
    <View gap={spacing.$4}>
      <SectionTitle title="Your extras today" />
      {shown.map((entry) => {
        const isDone = entry.status === 'done';
        const text =
          getEntryText(entry, prefersEasier) ??
          'A challenge from another version of Stretch';

        return (
          <View key={entry.id}>
            <ListRow
              detail={isDone ? 'Done' : 'Waiting for you'}
              icon={isDone ? icons.done : icons.started}
              onPress={open(entry)}
              title={text}
            />
            {isDone ? null : (
              <View paddingLeft={spacing.$40}>
                <TextAction
                  accessibilityLabel={`Put it back, ${text}`}
                  onPress={giveBack(entry.id)}
                  title="Put it back"
                />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};
