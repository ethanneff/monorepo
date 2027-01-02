import { type StaticScreenProps } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { describeBlock } from '@/library/texts';
import { type TabRoutes, useAppNavigation } from '@/navigation/routes';
import { KeepOne } from '@/plus/KeepOne';
import { mustPick } from '@/rules/access';
import { getBlockDay, getBlocks } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { getDueBlock } from '@/rules/due';
import { getFirstDay, isComingBack } from '@/rules/misses';
import { getMood } from '@/rules/mood';
import { hasStore } from '@/services';
import { useDay } from '@/store/store';
import { announce } from '@/ui/announce';
import { BigButton } from '@/ui/BigButton';
import { formatWeekday } from '@/ui/format';
import { Page } from '@/ui/Page';
import { useNow } from '@/ui/useNow';
import { Words } from '@/ui/Words';
import { Checklist } from './Checklist';
import { ComeBack } from './ComeBack';
import { Idle } from './Idle';
import { Notices } from './Notices';
import { NotYet } from './NotYet';
import { PetHeader } from './PetHeader';
import { SaveWarning } from './SaveWarning';

/** The block to do now, or what comes next. */
export const TodayScreen = ({
  route,
}: StaticScreenProps<TabRoutes['Today']>) => {
  const state = useDay();
  const now = useNow();
  const navigation = useAppNavigation();
  const today = getAppDay(now);
  /** The block being ticked. It stays until the person leaves it. */
  const [held, setHeld] = useState(
    route.params && { blockId: route.params.blockId, day: today },
  );
  const [openedOn, setOpenedOn] = useState<string>();
  const [beat, setBeat] = useState(0);

  const isHeld =
    held?.day === today &&
    getBlocks(state).some(({ id }) => id === held.blockId);
  const block = isHeld ? state.blocks[held.blockId] : getDueBlock(state, now);
  const blockId = block?.id;

  const hold = useCallback(
    (id: string) => {
      setHeld({ blockId: id, day: today });
      setBeat((count) => count + 1);

      const latest = useDay.getState();

      if (getBlockDay(latest, id, today)?.isDone === true) {
        announce(
          `All steps done. ${describeBlock(latest.blocks[id]).name} can be finished.`,
        );
      }
    },
    [today],
  );
  const handleTick = useCallback(() => {
    if (blockId !== undefined) {
      hold(blockId);
    }
  }, [blockId, hold]);
  const openAll = useCallback(() => {
    setOpenedOn(today);
  }, [today]);
  const finish = useCallback(() => {
    if (blockId === undefined) {
      return;
    }

    setHeld(undefined);
    navigation.navigate('Done', { blockId });
  }, [blockId, navigation]);

  if (hasStore && mustPick(state, now)) {
    return <KeepOne />;
  }

  if (openedOn !== today && isComingBack(state, now)) {
    return (
      <ComeBack
        now={now}
        onOpen={openAll}
        onTick={hold}
      />
    );
  }

  if (!block) {
    return <Idle now={now} />;
  }

  const { name, need, startsWhen } = describeBlock(block);
  const progress = getBlockDay(state, block.id, today);
  const isDone = progress?.isDone === true;
  const isNew = getFirstDay(state) === today && progress?.isStarted !== true;
  const mood = isDone ? 'happy' : getMood(state, now);

  return (
    <Page
      bar={
        isDone ? (
          <BigButton
            label={`Finish ${name}`}
            onPress={finish}
          />
        ) : undefined
      }
      header={
        <PetHeader
          beat={beat}
          fallback={formatWeekday(today)}
          // Someone who opened the whole block after a miss has begun again.
          mood={mood === 'sad' ? 'need' : mood}
          need={need}
        />
      }
      kind="tab"
    >
      <Words
        title={name}
        variant="section"
      />
      {startsWhen === undefined ? null : (
        <Words
          color="mutedForeground"
          title={startsWhen}
          variant="note"
        />
      )}
      <Checklist
        blockId={block.id}
        onTick={handleTick}
        today={today}
      />
      {isNew ? <NotYet blockId={block.id} /> : null}
      {isDone || isNew ? <SaveWarning /> : <Notices now={now} />}
    </Page>
  );
};
