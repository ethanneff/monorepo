import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useAccess } from '@/access';
import { Notice } from '@/ui/Notice';
import { CARD_ACTION, CARD_NOTE } from './cardCopy';
import { useManage } from './useManage';

/** Says that a payment failed while Oddquest+ is still on, and how to keep it. */
export const CardNotice = () => {
  const { isPlus, subscription } = useAccess();
  const { manage, problem } = useManage('payment');

  return isPlus && subscription.paymentFailed ? (
    <View gap={spacing.$12}>
      <Notice
        action={{ onPress: manage, title: CARD_ACTION }}
        text={CARD_NOTE}
      />
      {problem === undefined ? null : (
        <Notice
          text={problem}
          tone="error"
        />
      )}
    </View>
  ) : null;
};
