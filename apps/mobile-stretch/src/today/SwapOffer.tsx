import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { TextAction } from '@/ui/TextAction';
import { words } from '@/words';

type Properties = {
  readonly isPlus: boolean;
  /** How many swaps are left today. */
  readonly left: number;
};

/**
The way to more swaps, once the free one is used. It is in the page, away from the
place of the swap, so nobody opens the offer by tapping there twice.
*/
export const SwapOffer = ({ isPlus, left }: Properties) => {
  const navigation = useAppNavigation();

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { feature: 'swaps', trigger: 'feature' });
  }, [navigation]);

  return isPlus || left > 0 ? null : (
    <TextAction
      onPress={handleOffer}
      title={`Swap again with ${words.plus}`}
    />
  );
};
