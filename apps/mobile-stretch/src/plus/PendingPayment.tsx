import { Fragment, useCallback, useState } from 'react';
import { refreshAccess } from '@/access';
import { type Payment } from '@/rules/payment';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { Hero } from './Hero';
import { getPaymentCopy, PAYMENT_TITLE } from './paymentCopy';

/** The store never says that it was refused. A late yes still opens Oddquest+. */
const giveUp = () => {
  useStretch.setState({ payment: undefined });
};

type Properties = {
  readonly onClose: () => void;
  readonly payment: Payment;
};

/** After paying, until the store says that Oddquest+ is on. */
export const PendingPayment = ({ onClose, payment }: Properties) => {
  const [isChecking, setIsChecking] = useState(false);
  const { isPaid = false } = payment;
  const { lead, otherwise } = getPaymentCopy(payment);

  const handleCheck = useCallback(async () => {
    setIsChecking(true);
    await refreshAccess();
    setIsChecking(false);
  }, []);

  return (
    <Page
      footer={
        <Fragment>
          {isPaid ? (
            <ActionButton
              loading={isChecking}
              onPress={handleCheck}
              title="Check again"
            />
          ) : null}
          <ActionButton
            kind={isPaid ? 'quiet' : 'main'}
            onPress={onClose}
            title="Carry on with the free plan"
          />
        </Fragment>
      }
      second={
        isPaid ? undefined : (
          <ActionButton
            kind="quiet"
            onPress={giveUp}
            title="It was turned down. Choose a plan"
          />
        )
      }
    >
      <Hero
        isNew
        lead={lead}
        title={PAYMENT_TITLE}
      />
      {otherwise === undefined ? null : (
        <Words
          color="mutedForeground"
          title={otherwise}
        />
      )}
    </Page>
  );
};
