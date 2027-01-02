import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { useDay } from '@/store/store';
import { formatClock } from '@/ui/format';
import { Panel } from '@/ui/Panel';

/** When a block reminds, and the way to change it. */
export const ReminderLine = ({ blockId }: { readonly blockId: string }) => {
  const navigation = useAppNavigation();
  const block = useDay((state) => state.blocks[blockId]);
  const open = useCallback(() => {
    navigation.navigate('EditBlock', { blockId });
  }, [blockId, navigation]);

  return (
    <Panel
      action={block.remindAt ? 'Change it' : 'Set one'}
      detail={
        block.remindAt
          ? `At ${formatClock(block.remindAt)}, until it’s done`
          : 'No reminder'
      }
      onPress={open}
      title={describeBlock(block).name}
    />
  );
};
