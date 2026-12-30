import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { now } from '@/clock';
import { deleteEverything } from '@/data/account';
import { useAccount } from '@/data/status';
import { getStartState } from '@/navigation/getStartState';
import { useAppNavigation } from '@/navigation/routes';
import { getCancelPlace } from '@/plus/storeName';
import { useManage } from '@/plus/useManage';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { useTextSize } from '@/ui/useTextSize';
import { words } from '@/words';
import {
  describeDeleted,
  describePutAway,
  describeQuestion,
  OTHER_PHONES,
} from './deletionText';
import { explainDeletion } from './signInText';
import { usePutAway } from './usePutAway';
import { WhatStays } from './WhatStays';
import { clearExport } from './writeExport';

export const DeleteAccountScreen = () => {
  const navigation = useAppNavigation();
  const { state } = useAccount();
  const { isShort } = useTextSize();
  const [isDeleting, setIsDeleting] = useState(false);
  const [problem, setProblem] = useState<string>();
  const hasAccount = state === 'signedIn';
  const putAway = usePutAway();
  const { manage, problem: planProblem } = useManage();

  const handleExport = useCallback(() => {
    navigation.navigate('Export');
  }, [navigation]);

  const handleKeep = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleSignIn = useCallback(() => {
    navigation.navigate('SignIn');
  }, [navigation]);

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
            ? describeDeleted(putAway, hasAccount)
            : 'This phone held on to some files. Delete the Oddquest app to remove them too.',
        title:
          result === 'done'
            ? 'Everything is deleted'
            : 'Almost everything is deleted',
      });
    } catch (error) {
      setProblem(explainDeletion(error, now()));
      setIsDeleting(false);
    }
  }, [hasAccount, navigation, putAway]);

  const handleDelete = useCallback(async () => {
    const isSure = await confirm({
      action: 'Delete',
      detail: describeQuestion(putAway, hasAccount),
      isDestructive: true,
      keep: 'Keep it',
      title: 'Delete everything for good?',
    });

    if (isSure) {
      await remove();
    }
  }, [hasAccount, putAway, remove]);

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
      {putAway.people > 0 ? (
        <Notice text={describePutAway(putAway, hasAccount)} />
      ) : null}
      {hasAccount ? <Notice text={OTHER_PHONES} /> : null}
      <View gap={spacing.$4}>
        <ListRow
          detail="Keep a copy of your notes and photos"
          icon={icons.export}
          onPress={handleExport}
          title="Export first"
        />
        <ListRow
          detail={`Deleting doesn’t cancel Oddquest+. If you pay for it, cancel in ${getCancelPlace()}.`}
          icon={icons.payment}
          onPress={manage}
          title={words.manage}
        />
        {planProblem === undefined ? null : (
          <Notice
            text={planProblem}
            tone="error"
          />
        )}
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
