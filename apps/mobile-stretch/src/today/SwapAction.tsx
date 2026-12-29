import { View } from '@shared/components';
import { ActionButton } from '@/ui/ActionButton';
import { Words } from '@/ui/Words';

type Properties = {
  /** How many swaps are left today. */
  readonly left: number;
  readonly onSwap: () => void;
};

const noop = () => undefined;

/**
Another challenge for today. After the last swap, words take exactly its place: a
second tap there does nothing, and the button beside it stays as it is.
*/
export const SwapAction = ({ left, onSwap }: Properties) => {
  const hasSwap = left > 0;

  return (
    <View>
      <View
        accessibilityElementsHidden={!hasSwap}
        importantForAccessibility={hasSwap ? 'auto' : 'no-hide-descendants'}
        opacity={hasSwap ? 1 : 0}
        pointerEvents={hasSwap ? 'auto' : 'none'}
      >
        <ActionButton
          kind="quiet"
          onPress={hasSwap ? onSwap : noop}
          title="Swap it for another"
        />
      </View>
      {hasSwap ? null : (
        <View
          bottom={0}
          justifyContent="center"
          left={0}
          position="absolute"
          right={0}
          top={0}
        >
          <Words
            size="detail"
            textAlign="center"
            title="No swaps left today"
          />
        </View>
      )}
    </View>
  );
};
