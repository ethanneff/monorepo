import { useCallback, useState } from 'react';
import { refreshAccess } from '@/access';
import { useAppNavigation } from '@/navigation/routes';
import { getCancelPlace, getCancelTime } from '@/plus/storeName';
import { usePlans } from '@/plus/usePlans';
import { type Trial } from '@/plus/useTrial';
import { services } from '@/services';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { formatDay } from '@/ui/formatDay';
import { Notice } from '@/ui/Notice';
import { words } from '@/words';
import { NoteCard } from './NoteCard';

/** When a trial ends, what it costs then, and how to change that. */
export const TrialNote = ({ trial }: { readonly trial: Trial }) => {
  const navigation = useAppNavigation();
  const { items } = usePlans();
  const [canManage, setCanManage] = useState(true);
  const { endsOn, line, packageId, willRenew } = trial;
  const plan = items.find(({ id }) => id === packageId);
  const next = plan
    ? `Then you pay ${plan.price} for the ${plan.period}.`
    : 'Then your paid plan starts.';
  const text = willRenew
    ? `${next} To pay nothing, cancel ${getCancelTime()}.`
    : 'You won’t be charged. Everything you made is kept.';

  const handleGains = useCallback(() => {
    navigation.navigate('TrialGains');
  }, [navigation]);

  const handleManage = useCallback(async () => {
    try {
      setCanManage(true);
      await services.purchases.manage();
      await refreshAccess();
    } catch (error) {
      services.errors.capture(error);
      setCanManage(false);
    }
  }, []);

  return (
    <NoteCard
      actions={[
        ...(willRenew ? [{ onPress: handleManage, title: words.manage }] : []),
        ...(line
          ? [{ onPress: handleGains, title: 'See what it gave you' }]
          : []),
      ]}
      text={text}
      title={`Your free trial ends ${formatDay(endsOn)}`}
    >
      <ChangeAnnouncement text={willRenew ? undefined : text} />
      {canManage ? null : (
        <Notice
          text={`We couldn’t open your plan. You can change or cancel it in ${getCancelPlace()}.`}
          tone="error"
        />
      )}
    </NoteCard>
  );
};
