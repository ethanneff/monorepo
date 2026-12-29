import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { CARD_ACTION, CARD_TITLE, cardFacts, getCardLead } from './cardCopy';
import { FactList } from './FactList';
import { useManage } from './useManage';

type Properties = {
  readonly onClose: () => void;
  readonly wasTrial: boolean;
};

/** For someone who didn't leave: the store could not take the payment. */
export const FailedPayment = ({ onClose, wasTrial }: Properties) => {
  const { manage, problem } = useManage('payment');

  return (
    <Page
      footer={
        <ActionButton
          onPress={manage}
          title={CARD_ACTION}
        />
      }
      lead={getCardLead(wasTrial)}
      second={
        <ActionButton
          kind="quiet"
          onPress={onClose}
          title="Carry on with the free plan"
        />
      }
      title={CARD_TITLE}
    >
      <FactList facts={cardFacts} />
      {problem === undefined ? null : (
        <Notice
          text={problem}
          tone="error"
        />
      )}
    </Page>
  );
};
