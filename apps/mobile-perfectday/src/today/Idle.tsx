import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { getBlocks, getDoneDays } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { getLaterBlock } from '@/rules/due';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { formatMinutes } from '@/ui/format';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { Notices } from './Notices';
import { PetHeader } from './PetHeader';

type Later = ReturnType<typeof getLaterBlock>;

const sayLater = (later: Later, hasBlocks: boolean): string => {
  if (!hasBlocks) {
    return 'Pick a block to begin again.';
  }

  return later
    ? `${describeBlock(later.block).name} starts around ${formatMinutes(later.from)}.`
    : 'Nothing else is waiting. Enjoy your day.';
};

/** Today while no block is due: what comes later, and what else there is. */
export const Idle = ({ now }: { readonly now: number }) => {
  const state = useDay();
  const navigation = useAppNavigation();
  const hasDone = getDoneDays(state).includes(getAppDay(now));
  const openDay = useCallback(() => {
    navigation.navigate('Tabs', { screen: 'My day' });
  }, [navigation]);

  return (
    <Page
      footer={
        <BigButton
          label="See my day"
          onPress={openDay}
          tone="line"
        />
      }
      header={
        <PetHeader
          fallback={hasDone ? 'All done for now' : 'Nothing to do now'}
          mood={hasDone ? 'happy' : 'calm'}
          title={hasDone ? undefined : 'Nothing to do now'}
        />
      }
      kind="tab"
    >
      <Words
        title={sayLater(getLaterBlock(state, now), getBlocks(state).length > 0)}
      />
      <Notices now={now} />
    </Page>
  );
};
