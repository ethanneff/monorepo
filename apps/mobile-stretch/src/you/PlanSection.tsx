import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { useAccess } from '@/access';
import { useAppNavigation } from '@/navigation/routes';
import { getCancelPlace, storeName } from '@/plus/storeName';
import { type CheckoutStatus, useCheckout } from '@/plus/useCheckout';
import { usePlans } from '@/plus/usePlans';
import { services } from '@/services';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { SectionTitle } from '@/ui/SectionTitle';
import { usePlanLine } from './usePlanLine';

const problems: Partial<Record<CheckoutStatus, string>> = {
  notFound: `${storeName[0].toUpperCase()}${storeName.slice(1)} has no Stretch+ for you on this account.`,
  restoreFailed: `We couldn’t reach ${storeName}. Try again in a moment.`,
};

export const PlanSection = () => {
  const navigation = useAppNavigation();
  const { isPlus } = useAccess();
  const line = usePlanLine();
  const { items } = usePlans();
  const { restore, status } = useCheckout('feature');
  const [hasRestored, setHasRestored] = useState(false);
  const [canManage, setCanManage] = useState(true);
  const problem = problems[status];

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

  const handleRestore = useCallback(async () => {
    setHasRestored(false);
    await restore(items);
    setHasRestored(true);
  }, [items, restore]);

  return (
    <View gap={spacing.$4}>
      <SectionTitle title="Stretch+" />
      <ListRow
        detail={line}
        icon="creation-outline"
        onPress={handlePlan}
        title={isPlus ? 'Manage your plan' : 'Your plan'}
      />
      <ListRow
        detail={
          status === 'restoring'
            ? 'Looking for a plan you bought before…'
            : 'If you bought it before, or on another phone'
        }
        icon="restore"
        onPress={handleRestore}
        title="Restore Stretch+"
      />
      {canManage ? null : (
        <Notice
          text={`We couldn’t open your plan. You can change or cancel it in ${getCancelPlace()}.`}
          tone="error"
        />
      )}
      {problem ? (
        <Notice
          isNew
          text={problem}
          tone={status === 'restoreFailed' ? 'error' : 'info'}
        />
      ) : null}
      {hasRestored && status === 'idle' && isPlus ? (
        <Notice
          isNew
          text="Stretch+ is on."
        />
      ) : null}
    </View>
  );
};
