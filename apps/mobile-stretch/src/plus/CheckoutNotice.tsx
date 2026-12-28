import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Notice } from '@/ui/Notice';
import { words } from '@/words';
import { checkoutCopy } from './checkoutCopy';
import { type CheckoutStatus } from './useCheckout';

/** How buying or restoring went, close to the button that started it. */
export const CheckoutNotice = ({
  onRestore,
  status,
}: {
  readonly onRestore: () => void;
  readonly status: CheckoutStatus;
}) => {
  const message = checkoutCopy[status];

  return message ? (
    <View paddingBottom={spacing.$8}>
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
    </View>
  ) : null;
};
