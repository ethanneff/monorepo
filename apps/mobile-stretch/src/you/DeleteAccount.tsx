import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { now } from '@/clock';
import { deleteEverything } from '@/data/account';
import { useAccount } from '@/data/status';
import { getStartState } from '@/navigation/getStartState';
import { useAppNavigation } from '@/navigation/routes';
import { getCancelPlace } from '@/plus/storeName';
import { services } from '@/services';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { FooterActions } from '@/ui/FooterActions';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { explain } from './signInText';
import { clearExport } from './writeExport';

export const DeleteAccountScreen = () => {
  const navigation = useAppNavigation();
  const { state } = useAccount();
  const [isDeleting, setIsDeleting] = useState(false);
  const [problem, setProblem] = useState<string>();
  const hasAccount = state === 'signedIn';
  const place = hasAccount
    ? 'on this phone or in your account'
    : 'on this phone';

  const handleExport = useCallback(() => {
    navigation.navigate('Export');
  }, [navigation]);

  const handleKeep = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleSignIn = useCallback(() => {
    navigation.navigate('SignIn');
  }, [navigation]);

  const handleManage = useCallback(async () => {
    try {
      await services.purchases.manage();
    } catch (error) {
      services.errors.capture(error);
      setProblem(
        `We couldn’t open your plan. You can cancel it in ${getCancelPlace()}.`,
      );
    }
  }, []);

  const remove = useCallback(async () => {
    setProblem(undefined);
    setIsDeleting(true);

    try {
      const result = await deleteEverything(hasAccount);

      clearExport();
      navigation.reset(getStartState());
      void confirm({
        action: 'OK',
        detail:
          result === 'done'
            ? `Nothing of yours is left ${place}.`
            : 'This phone held on to some files. Delete the Stretch app to remove them too.',
        title:
          result === 'done'
            ? 'Everything is deleted'
            : 'Almost everything is deleted',
      });
    } catch (error) {
      setProblem(`Nothing was deleted. ${explain(error, undefined, now())}`);
      setIsDeleting(false);
    }
  }, [hasAccount, navigation, place]);

  const handleDelete = useCallback(async () => {
    const isSure = await confirm({
      action: 'Delete',
      detail: 'Nobody can bring it back, and that includes us.',
      isDestructive: true,
      keep: 'Keep it',
      title: 'Delete everything for good?',
    });

    if (isSure) {
      await remove();
    }
  }, [remove]);

  return (
    <Page
      footer={
        <FooterActions
          main={
            <ActionButton
              loading={isDeleting}
              onPress={handleDelete}
              title={hasAccount ? 'Delete my account' : 'Delete everything'}
            />
          }
          second={
            <ActionButton
              disabled={isDeleting}
              kind="quiet"
              onPress={handleKeep}
              title="Keep it"
            />
          }
        />
      }
      lead={`This deletes your notes, photos, points, and choices ${hasAccount ? 'from this phone and from your account' : 'from this phone'}. It can’t be undone.`}
      title={hasAccount ? 'Delete your account?' : 'Delete everything?'}
    >
      <View gap={spacing.$4}>
        <ListRow
          detail="Keep a copy of your notes and photos"
          icon="export-variant"
          onPress={handleExport}
          title="Export first"
        />
        <ListRow
          detail={`Deleting doesn’t cancel Stretch+. If you pay for it, cancel in ${getCancelPlace()}.`}
          icon="credit-card-outline"
          onPress={handleManage}
          title="Manage subscription"
        />
      </View>
      {hasAccount ? (
        <Notice text="If you use another app we make, your sign-in stays for that app." />
      ) : null}
      {state === 'ended' ? (
        <Notice
          action={{ onPress: handleSignIn, title: 'Sign in' }}
          text="You were signed out, so this only deletes what’s on this phone. Sign in to delete your backup too."
        />
      ) : null}
      {problem ? (
        <Notice
          text={problem}
          tone="error"
        />
      ) : null}
    </Page>
  );
};
