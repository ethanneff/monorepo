import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { findDraft, getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { formatDay } from '@/ui/formatDay';
import { Words } from '@/ui/Words';
import { type LeftOpen } from './getLeftOpen';
import { describeRunAtStake } from './getRunAtStake';
import { letGo } from './letGo';
import { NoteCard } from './NoteCard';
import { useFinishLeftOpen } from './useFinishLeftOpen';

type Properties = {
  readonly leftOpen: LeftOpen;
  /** Whether it says which run ends, when nothing above it does. */
  readonly showsRun: boolean;
};

/** An earlier day's challenge, to finish or to let go. */
export const LeftOpenCard = ({ leftOpen, showsRun }: Properties) => {
  const { entry, hasDraft, isRepeat, runAtStake } = leftOpen;
  const { day, id } = entry;
  const draft = useStretch((state) => findDraft(state, id));
  const hard = useStretch(({ choices }) => choices.hard);
  const handleFinish = useFinishLeftOpen(id);
  // Another phone can have swapped today's while someone wrote about it here.
  const when = day === getDay(now()) ? 'earlier today' : formatDay(day);
  const draftTitle = `${draft?.note?.trim() ? 'A note' : 'Unfinished'} from ${when}`;
  const run =
    showsRun && runAtStake > 0 ? describeRunAtStake(runAtStake) : undefined;
  // Today's card has the same words already.
  const text = isRepeat ? undefined : getEntryText(entry, hard);

  const handleLetGo = useCallback(() => {
    void letGo(id);
  }, [id]);

  return (
    <NoteCard
      actions={[
        { onPress: handleFinish, title: 'Finish it' },
        { onPress: handleLetGo, title: 'Let it go' },
      ]}
      text={text ?? run ?? 'The same challenge as today’s'}
      title={hasDraft ? draftTitle : 'Yesterday’s is still open'}
    >
      {text === undefined || run === undefined ? null : (
        <View paddingTop={spacing.$8}>
          <Words title={run} />
        </View>
      )}
    </NoteCard>
  );
};
