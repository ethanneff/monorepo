import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { getCancelTime } from '@/plus/storeName';
import { useManage } from '@/plus/useManage';
import { usePlans } from '@/plus/usePlans';
import { type Trial } from '@/plus/useTrial';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { formatDay } from '@/ui/formatDay';
import { Notice } from '@/ui/Notice';
import { words } from '@/words';
import { NoteCard } from './NoteCard';

/** When a trial ends, what it costs then, and how to change that. */
export const TrialNote = ({ trial }: { readonly trial: Trial }) => {
  const navigation = useAppNavigation();
  const { items } = usePlans();
  const { manage, problem } = useManage();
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

  return (
    <NoteCard
      actions={[
        ...(willRenew ? [{ onPress: manage, title: words.manage }] : []),
        ...(line
          ? [{ onPress: handleGains, title: 'See what it gave you' }]
          : []),
      ]}
      text={text}
      title={`Your free trial ends ${formatDay(endsOn)}`}
    >
      <ChangeAnnouncement text={willRenew ? undefined : text} />
      {problem === undefined ? null : (
        <Notice
          text={problem}
          tone="error"
        />
      )}
    </NoteCard>
  );
};
