import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { getPaymentCopy, PAYMENT_TITLE } from '@/plus/paymentCopy';
import { usePayment } from '@/plus/usePayment';
import { ListRow } from '@/ui/ListRow';

/** Says that a payment for Stretch+ still waits, for as long as it does. */
export const PaymentRow = () => {
  const navigation = useAppNavigation();
  const payment = usePayment();

  const handlePress = useCallback(() => {
    navigation.navigate('Offer', { trigger: 'feature' });
  }, [navigation]);

  return payment ? (
    <ListRow
      detail={getPaymentCopy(payment).short}
      icon="clock-outline"
      onPress={handlePress}
      title={PAYMENT_TITLE}
    />
  ) : null;
};
