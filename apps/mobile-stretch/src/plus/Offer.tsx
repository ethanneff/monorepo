import { useEffect, useMemo } from 'react';
import { getAccess, useAccess } from '@/access';
import { type ScreenProperties } from '@/navigation/routes';
import { Page } from '@/ui/Page';
import { OfferPage } from './OfferPage';
import { PlusWelcome } from './PlusWelcome';
import { useLeaveOffer } from './useLeaveOffer';

export const OfferScreen = ({ route }: ScreenProperties<'Offer'>) => {
  const { feature, trigger } = route.params;
  const { isPlus } = useAccess();
  const hadPlus = useMemo(() => getAccess().isPlus, []);
  const { close, openFeature } = useLeaveOffer(trigger);

  // Someone who already has Stretch+ gets what they tapped, and no offer.
  useEffect(() => {
    if (!hadPlus) {
      return;
    }

    if (feature) {
      openFeature(feature);
    } else {
      close();
    }
  }, [close, feature, hadPlus, openFeature]);

  if (hadPlus) {
    return <Page />;
  }

  return isPlus ? (
    <PlusWelcome
      feature={feature}
      onOpen={openFeature}
      trigger={trigger}
    />
  ) : (
    <OfferPage
      feature={feature}
      onClose={close}
      trigger={trigger}
    />
  );
};
