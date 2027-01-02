import { View } from '@shared/components';
import { useCallback } from 'react';
import { deleteEverything } from '@/data/account';
import { useAccount } from '@/data/status';
import { useAppNavigation } from '@/navigation/routes';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { Panel } from '@/ui/Panel';
import { Words } from '@/ui/Words';
import { useTask } from './useTask';

/** Deletes all there is, after saying what that means. */
export const DeleteAllScreen = () => {
  const navigation = useAppNavigation();
  const { email, state } = useAccount();
  const { isBusy, problem, run } = useTask();
  const canRenew = useDay(({ plus }) => plus?.subscription.willRenew === true);

  const remove = useCallback(() => {
    run(async () => {
      await deleteEverything();
      navigation.reset({ routes: [{ name: 'FirstVisit' }] });
    });
  }, [navigation, run]);
  const leave = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return (
    <Page
      footer={
        <View gap={8}>
          <BigButton
            disabled={isBusy}
            label={isBusy ? 'Deleting…' : 'Delete everything'}
            onPress={remove}
            tone="danger"
          />
          <BigButton
            label="Keep it"
            onPress={leave}
          />
        </View>
      }
      header={
        <Words
          title="Delete everything?"
          variant="hero"
        />
      }
    >
      <Words title="Your pet, blocks, steps and days are deleted from this phone. This can’t be undone." />
      {email === undefined ? null : (
        <Words
          title={
            state === 'signedIn'
              ? `The backup of ${email} is deleted too, and so is the account unless another of our apps uses it.`
              : `The backup of ${email} stays, because this phone is signed out. To delete it too, sign in again first.`
          }
        />
      )}
      {canRenew ? (
        <Panel
          detail="Deleting doesn’t end your Plus subscription. Cancel it in the store too, or it is paid again."
          title="Plus goes on"
          tone="chart3"
        />
      ) : null}
      {problem === undefined ? null : (
        <Panel
          detail={problem}
          title="Not everything is deleted"
          tone="chart3"
        />
      )}
    </Page>
  );
};
