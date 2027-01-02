import { useCallback } from 'react';
import { Option } from '@/ui/Option';

type Properties = {
  readonly id: string;
  readonly isPicked: boolean;
  readonly name: string;
  readonly onPick: (id: string) => void;
  readonly steps: string;
  readonly why: string;
};

/** A ready-made block to pick. */
export const BlockChoice = ({
  id,
  isPicked,
  name,
  onPick,
  steps,
  why,
}: Properties) => {
  const pick = useCallback(() => {
    onPick(id);
  }, [id, onPick]);

  return (
    <Option
      detail={steps}
      isPicked={isPicked}
      note={why}
      onPress={pick}
      title={name}
    />
  );
};
