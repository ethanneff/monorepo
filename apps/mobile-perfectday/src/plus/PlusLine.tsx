import { type Subscription } from '@shared/services';
import { getDay } from '@shared/time';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { hasStore, services } from '@/services';
import { useDay } from '@/store/store';
import { formatDay } from '@/ui/format';
import { Panel } from '@/ui/Panel';
import { reportStore, useIsPlus } from './access';

const say = ({ endsAt, isTrial, willRenew }: Subscription): string => {
  if (endsAt === undefined) {
    return 'Yours for good. Thank you.';
  }

  const day = formatDay(getDay(endsAt));

  if (isTrial) {
    return willRenew
      ? `Free until ${day}. Then it is paid, unless you cancel before.`
      : `Free until ${day}. It ends then, and nothing is paid.`;
  }

  return willRenew ? `Renews on ${day}.` : `On until ${day}, and not renewed.`;
};

const manage = async (): Promise<void> => {
  try {
    await services.purchases.manage();
  } catch (error) {
    reportStore(error);
  }
};

/** Which plan someone is on, and the way to change it. */
export const PlusLine = () => {
  const navigation = useAppNavigation();
  const isPlus = useIsPlus();
  const answer = useDay((state) => state.plus);
  const canChange = answer?.subscription.endsAt !== undefined;
  const open = useCallback(() => {
    navigation.navigate('Plus');
  }, [navigation]);
  const change = useCallback(() => {
    void manage();
  }, []);

  if (!hasStore) {
    return null;
  }

  return isPlus && answer ? (
    <Panel
      action={canChange ? 'Change or cancel' : undefined}
      detail={say(answer.subscription)}
      onPress={canChange ? change : undefined}
      title="Plus"
    />
  ) : (
    <Panel
      action="See Plus"
      detail="One block, for as long as you like."
      onPress={open}
      title="Free"
    />
  );
};
