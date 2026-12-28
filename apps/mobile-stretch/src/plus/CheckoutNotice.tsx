import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Announcement } from '@/ui/Announcement';
import { Notice } from '@/ui/Notice';
import { storeName } from './storeName';
import { type CheckoutStatus } from './useCheckout';

const messages: Partial<
  Record<CheckoutStatus, { text: string; tone: 'error' | 'info' }>
> = {
  cancelled: {
    text: 'No problem. You haven’t subscribed, and there’s nothing to pay.',
    tone: 'info',
  },
  failed: {
    text: 'That didn’t go through, so Stretch+ isn’t on. Try again, or tap Restore purchases if you were charged.',
    tone: 'error',
  },
  notFound: {
    text: `${storeName === 'Google Play' ? storeName : 'The App Store'} has no Stretch+ plan for the account on this phone.`,
    tone: 'info',
  },
  restoreFailed: {
    text: `We couldn’t reach ${storeName} to look for your plan. Check your connection and try again.`,
    tone: 'error',
  },
  restoring: { text: 'Looking for a plan you already have', tone: 'info' },
  unconfirmed: {
    text: `Thank you. Your purchase went through, and ${storeName} still has to confirm it. There’s no need to buy again.`,
    tone: 'info',
  },
};

/** How buying or restoring went, close to the button that started it. */
export const CheckoutNotice = ({
  status,
}: {
  readonly status: CheckoutStatus;
}) => {
  const message = messages[status];

  return message ? (
    <View paddingBottom={spacing.$8}>
      {message.tone === 'info' ? <Announcement text={message.text} /> : null}
      <Notice
        text={message.text}
        tone={message.tone}
      />
    </View>
  ) : null;
};
