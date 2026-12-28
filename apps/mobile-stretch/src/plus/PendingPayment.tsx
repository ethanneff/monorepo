import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';
import { Hero } from './Hero';
import { storeName } from './storeName';

type Properties = { readonly onClose: () => void };

/** After paying in a way that takes time. The store says when it is through. */
export const PendingPayment = ({ onClose }: Properties) => (
  <Page
    footer={
      <ActionButton
        onPress={onClose}
        title="Carry on with the free plan"
      />
    }
  >
    <Hero
      isNew
      lead={`It’s waiting to be approved, by your bank or a parent for example. Once ${storeName} has it, Stretch+ opens by itself. There’s no need to pay again.`}
      title="Your payment is on its way"
    />
  </Page>
);
