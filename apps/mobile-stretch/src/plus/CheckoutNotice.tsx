import { Notice } from '@/ui/Notice';
import { words } from '@/words';
import { checkoutCopy } from './checkoutCopy';
import { type CheckoutStatus } from './useCheckout';

/** How buying or restoring went, under the plans it is about. */
export const CheckoutNotice = ({
  onRestore,
  status,
}: {
  readonly onRestore: () => void;
  readonly status: CheckoutStatus;
}) => {
  const message = checkoutCopy[status];

  return message ? (
    <Notice
      action={
        message.canRestore
          ? { onPress: onRestore, title: words.restore }
          : undefined
      }
      isNew
      text={message.text}
      tone={message.tone}
    />
  ) : null;
};
