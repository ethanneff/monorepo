import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useRef, useState } from 'react';
import { type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { now } from '@/clock';
import { deleteEverything } from '@/data/account';
import { useAccount } from '@/data/status';
import { getStartState } from '@/navigation/getStartState';
import { useAppNavigation } from '@/navigation/routes';
import { getCancelPlace } from '@/plus/storeName';
import { services } from '@/services';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { useTextSize } from '@/ui/useTextSize';
import { words } from '@/words';
import { describeDeleted } from './deletionText';
import { explainDeletion } from './signInText';
import { WhatStays } from './WhatStays';
import { clearExport } from './writeExport';

export const DeleteAccountScreen = () => {
  const navigation = useAppNavigation();
  const pageRef = useRef<KeyboardAwareScrollViewRef>(null);
  const { state } = useAccount();
  const { isShort } = useTextSize();
  const [isDeleting, setIsDeleting] = useState(false);
  const [problem, setProblem] = useState<string>();
  const hasAccount = state === 'signedIn';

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
            ? describeDeleted(hasAccount)
            : 'This phone held on to some files. Delete the Stretch app to remove them too.',
        title:
          result === 'done'
            ? 'Everything is deleted'
            : 'Almost everything is deleted',
      });
    } catch (error) {
      setProblem(explainDeletion(error, now()));
      // It stands at the top, and the page can be scrolled.
      pageRef.current?.scrollTo({ animated: true, y: 0 });
      setIsDeleting(false);
    }
  }, [hasAccount, navigation]);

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
        <ActionButton
          disabled={isDeleting}
          onPress={handleKeep}
          title="Keep it"
        />
      }
      lead={`This deletes your notes, photos, points, and choices ${hasAccount ? 'from this phone and from your account' : 'from this phone'}. It can’t be undone.`}
      scrollRef={pageRef}
      second={
        <View paddingTop={isShort ? 0 : spacing.$8}>
          <ActionButton
            kind="destructive"
            loading={isDeleting}
            onPress={handleDelete}
            title={hasAccount ? 'Delete my account' : 'Delete everything'}
          />
        </View>
      }
      title={hasAccount ? 'Delete your account?' : 'Delete everything?'}
    >
      {problem ? (
        <Notice
          text={problem}
          tone="error"
        />
      ) : null}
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
          title={words.manage}
        />
      </View>
      <WhatStays hasAccount={hasAccount} />
      {hasAccount ? (
        <Notice text="If you use another app we make, your sign-in stays for that app." />
      ) : null}
      {state === 'ended' ? (
        <Notice
          action={{ onPress: handleSignIn, title: 'Sign in' }}
          text="You were signed out, so this only deletes what’s on this phone. Sign in to delete your backup too."
        />
      ) : null}
    </Page>
  );
};
