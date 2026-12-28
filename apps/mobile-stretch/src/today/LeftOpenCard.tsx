import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { getChallenge } from '@/challenges/library';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { confirm } from '@/ui/confirm';
import { formatDay } from '@/ui/formatDay';
import { TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';

type Properties = {
  readonly entry: Entry;
  readonly hasDraft: boolean;
  readonly onLetGo: (id: string) => void;
};

/** An earlier day's challenge, to finish or to let go. */
export const LeftOpenCard = ({ entry, hasDraft, onLetGo }: Properties) => {
  const { borderRadius, colors } = useTheme();
  const navigation = useAppNavigation();
  const { challengeId, day, id } = entry;

  const handleFinish = useCallback(() => {
    navigation.navigate(hasDraft ? 'Reflect' : 'Challenge', { entryId: id });
  }, [hasDraft, id, navigation]);

  const handleLetGo = useCallback(async () => {
    if (!hasDraft) {
      onLetGo(id);

      return;
    }

    const isSure = await confirm({
      action: 'Delete the note',
      detail: 'It was never saved as a memory.',
      isDestructive: true,
      keep: 'Keep it',
      title: 'Delete this note?',
    });

    if (!isSure) {
      return;
    }

    useStretch.getState().actions.discardDraft(id);
    onLetGo(id);
  }, [hasDraft, id, onLetGo]);

  return (
    <View
      backgroundColor={colors.muted}
      borderRadius={borderRadius.$16}
      paddingHorizontal={spacing.$16}
      paddingTop={spacing.$16}
    >
      <View gap={spacing.$4}>
        <Words
          size="strong"
          title={
            hasDraft
              ? `A note from ${formatDay(day)}`
              : 'Yesterday’s is still open'
          }
        />
        <Words
          color="mutedForeground"
          title={getChallenge(challengeId)?.text ?? ''}
        />
      </View>
      <View
        columnGap={spacing.$24}
        flexDirection="row"
        flexWrap="wrap"
      >
        <TextAction
          onPress={handleFinish}
          title="Finish it"
        />
        <TextAction
          onPress={handleLetGo}
          title="Let it go"
        />
      </View>
    </View>
  );
};
