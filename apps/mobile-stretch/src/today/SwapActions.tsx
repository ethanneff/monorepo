import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { ActionButton } from '@/ui/ActionButton';
import { Words } from '@/ui/Words';
import { words } from '@/words';

type Properties = {
  readonly isPlus: boolean;
  /** How many swaps are left today. */
  readonly left: number;
  readonly onSwap: () => void;
  /** Given while the last swap can still be undone. */
  readonly onUndo?: () => void;
};

/** Another challenge for today, or the one before it. */
export const SwapActions = ({ isPlus, left, onSwap, onUndo }: Properties) => {
  const navigation = useAppNavigation();

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { feature: 'swaps', trigger: 'feature' });
  }, [navigation]);

  const swap = (() => {
    if (left > 0) {
      return (
        <ActionButton
          kind="quiet"
          onPress={onSwap}
          title="Swap it for another"
        />
      );
    }

    return isPlus ? (
      <View
        justifyContent="center"
        minHeight={spacing.$48}
      >
        <Words
          size="detail"
          textAlign="center"
          title="That was the last swap for today"
        />
      </View>
    ) : (
      <ActionButton
        kind="quiet"
        onPress={handleOffer}
        title={`Swap again with ${words.plus}`}
      />
    );
  })();

  return onUndo ? (
    <View
      alignItems="center"
      columnGap={spacing.$8}
      flexDirection="row"
      flexWrap="wrap"
      justifyContent="center"
    >
      <ActionButton
        kind="quiet"
        onPress={onUndo}
        title="Undo"
      />
      {swap}
    </View>
  ) : (
    swap
  );
};
