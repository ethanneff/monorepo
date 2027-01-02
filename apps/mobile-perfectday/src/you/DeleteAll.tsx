import { View } from '@shared/components';
import { useCallback } from 'react';
import { deleteEverything, DeletionError } from '@/data/account';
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
  const email = useDay((state) => state.ownerEmail);
  const { isBusy, problem, run } = useTask();

  const remove = useCallback(() => {
    run(async () => {
      try {
        await deleteEverything();
      } catch (error) {
        // The reason is what the person can do something about.
        throw error instanceof DeletionError ? error.cause : error;
      }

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
      isPushed
    >
      <Words title="Your pet, blocks, steps and days are deleted from this phone. This can’t be undone." />
      {email === undefined ? null : (
        <Words
          title={`The backup of ${email} is deleted too, and so is the account unless another of our apps uses it.`}
        />
      )}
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
