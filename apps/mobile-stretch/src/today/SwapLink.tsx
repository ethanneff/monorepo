import { TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';

type Properties = {
  /** How many swaps are left today. */
  readonly left: number;
  readonly onSwap: () => void;
};

/** `SwapAction` in the page, with the other links under the challenge. */
export const SwapLink = ({ left, onSwap }: Properties) =>
  left > 0 ? (
    <TextAction
      onPress={onSwap}
      title="Swap it for another"
    />
  ) : (
    <Words
      size="detail"
      title="No swaps left today"
    />
  );
