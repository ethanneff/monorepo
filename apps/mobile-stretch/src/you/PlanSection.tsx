import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { useAccess } from '@/access';
import { useAppNavigation } from '@/navigation/routes';
import { getPaymentCopy } from '@/plus/paymentCopy';
import { getCancelPlace } from '@/plus/storeName';
import { usePayment } from '@/plus/usePayment';
import { useTrial } from '@/plus/useTrial';
import { services } from '@/services';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { SectionTitle } from '@/ui/SectionTitle';
import { words } from '@/words';
import { usePlanLine } from './usePlanLine';
import { useRestore } from './useRestore';

type Properties = {
  /** Whether the screen opened for this part. */
  readonly isNew: boolean;
};

export const PlanSection = ({ isNew }: Properties) => {
  const navigation = useAppNavigation();
  const { isPlus } = useAccess();
  const line = usePlanLine();
  const payment = usePayment();
  const trial = useTrial();
  const { answer, isRestoring, restore } = useRestore();
  const [canManage, setCanManage] = useState(true);

  const handlePlan = useCallback(async () => {
    if (!isPlus) {
      navigation.navigate('Offer', { trigger: 'feature' });

      return;
    }

    try {
      setCanManage(true);
      await services.purchases.manage();
    } catch (error) {
      services.errors.capture(error);
      setCanManage(false);
    }
  }, [isPlus, navigation]);

  const handleTrial = useCallback(() => {
    navigation.navigate('TrialGains');
  }, [navigation]);

  return (
    <View gap={spacing.$4}>
      <SectionTitle
        isNew={isNew}
        title={words.plus}
      />
      <ListRow
        detail={payment ? getPaymentCopy(payment).plan : line}
        icon={icons.plus}
        onPress={handlePlan}
        title={isPlus ? words.manage : 'Your plan'}
      />
      {trial ? (
        <ListRow
          detail={trial.line ?? 'See what it opens'}
          icon={icons.trial}
          onPress={handleTrial}
          title="Your trial so far"
        />
      ) : null}
      <ListRow
        detail={
          isRestoring
            ? 'Looking for a plan you bought before…'
            : 'If you bought it before, or on another phone'
        }
        icon={icons.restore}
        onPress={restore}
        title={words.restore}
      />
      {canManage ? null : (
        <Notice
          text={`We couldn’t open your plan. You can change or cancel it in ${getCancelPlace()}.`}
          tone="error"
        />
      )}
      {answer ? (
        <Notice
          isNew
          text={answer.text}
          tone={answer.tone}
        />
      ) : null}
    </View>
  );
};
