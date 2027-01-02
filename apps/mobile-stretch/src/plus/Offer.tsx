import { now } from '@shared/time';
import { useEffect, useMemo } from 'react';
import { getAccess, useAccess } from '@/access';
import { type ScreenProperties } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { Page } from '@/ui/Page';
import { FailedPayment } from './FailedPayment';
import { getLapse } from './getLapse';
import { OfferPage } from './OfferPage';
import { PendingPayment } from './PendingPayment';
import { PlusWelcome } from './PlusWelcome';
import { useLeaveOffer } from './useLeaveOffer';
import { getPayment, usePayment } from './usePayment';

export const OfferScreen = ({ route }: ScreenProperties<'Offer'>) => {
  const { feature, trigger } = route.params;
  const { isPlus } = useAccess();
  const lapse = getLapse(
    useStretch(({ access }) => access),
    now(),
  );
  const hadPlus = useMemo(() => getAccess().isPlus, []);
  const payment = usePayment();
  // Nothing is offered then, so it is not counted as an offer either.
  const wasWaiting = useMemo(() => getPayment() !== undefined, []);
  const { close, openFeature } = useLeaveOffer(trigger);

  // Someone who already has Oddquest+ gets what they tapped, and no offer.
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

  if (payment && wasWaiting) {
    return (
      <PendingPayment
        onClose={close}
        payment={payment}
      />
    );
  }

  // The store still tries to take the payment, so another plan could cost twice.
  if (!isPlus && lapse?.kind === 'payment') {
    return (
      <FailedPayment
        onClose={close}
        wasTrial={lapse.wasTrial}
      />
    );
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
      isNew={wasWaiting}
      onClose={close}
      trigger={trigger}
    />
  );
};
