import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { type Block } from '@/types';
import { Option } from '@/ui/Option';

/** One block to go on with. */
export const KeepOption = ({
  block,
  isPicked,
  onPick,
}: {
  readonly block: Block;
  readonly isPicked: boolean;
  readonly onPick: (id: string) => void;
}) => {
  const pick = useCallback(() => {
    onPick(block.id);
  }, [block.id, onPick]);

  return (
    <Option
      isPicked={isPicked}
      onPress={pick}
      title={describeBlock(block).name}
    />
  );
};
