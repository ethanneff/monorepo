import { View } from '@shared/components';
import { now } from '@shared/time';
import { spacing } from '@shared/utils';
import { useCallback, useEffect, useState } from 'react';
import { signOut, tryToSync } from '@/data/account';
import { useAccount } from '@/data/status';
import { getStartState } from '@/navigation/getStartState';
import { useAppNavigation } from '@/navigation/routes';
import { selectUnsent } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { count } from '@/today/count';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { usePageProblem } from '@/ui/usePageProblem';
import { describePutAway } from './deletionText';
import { explain } from './signInText';
import { usePutAway } from './usePutAway';

const TITLE = 'What about the days on this phone?';

export const SignOutScreen = () => {
  const navigation = useAppNavigation();
  const { email = 'the same email' } = useAccount();
  const unsent = useStretch((state) => selectUnsent(state).length);
  const hasPhotos = useStretch(({ entries }) =>
    Object.values(entries).some(({ photo }) => photo),
  );
  const putAway = usePutAway();
  const [choice, setChoice] = useState<'keep' | 'remove'>('keep');
  const [isLeaving, setIsLeaving] = useState(false);
  const { clearProblem, problem, showProblem } = usePageProblem();

  // The last changes should be safe before someone removes them here.
  useEffect(() => {
    void tryToSync();
  }, []);

  const handleKeep = useCallback(() => {
    setChoice('keep');
  }, []);

  const handleRemove = useCallback(() => {
    setChoice('remove');
  }, []);

  const handleStay = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleExport = useCallback(() => {
    navigation.navigate('Export');
  }, [navigation]);

  const handleSignOut = useCallback(async () => {
    clearProblem();
    setIsLeaving(true);

    try {
      if ((await signOut(choice)) === 'done') {
        navigation.reset(getStartState());

        return;
      }

      showProblem(
        'You’re signed out, but this phone couldn’t put your days away. Check that it has free space.',
      );
    } catch (error) {
      showProblem(explain(error, undefined, now()));
    }

    setIsLeaving(false);
  }, [choice, clearProblem, navigation, showProblem]);

  return (
    <Page
      footer={
        <ActionButton
          kind={choice === 'keep' ? 'main' : 'destructive'}
          loading={isLeaving}
          onPress={handleSignOut}
          title={choice === 'keep' ? 'Sign out' : 'Sign out and remove'}
        />
      }
      second={
        <ActionButton
          disabled={isLeaving}
          kind="quiet"
          onPress={handleStay}
          title="Stay signed in"
        />
      }
      title={TITLE}
    >
      <View
        accessibilityLabel={TITLE}
        accessibilityRole="radiogroup"
        gap={spacing.$12}
      >
        <OptionTile
          checked={choice === 'keep'}
          detail={`Hidden until you sign in with ${email} again`}
          onPress={handleKeep}
          role="radio"
          title="Keep them on this phone"
        />
        <OptionTile
          checked={choice === 'remove'}
          detail="Your backup stays in your account"
          onPress={handleRemove}
          role="radio"
          title="Remove them from this phone"
        />
      </View>
      {choice === 'remove' && hasPhotos ? (
        <Notice
          action={{ onPress: handleExport, title: 'Export first' }}
          isNew
          text="Your photos are only on this phone, so removing deletes them for good."
        />
      ) : null}
      {choice === 'remove' && putAway.people > 0 ? (
        <Notice text={describePutAway(putAway, true)} />
      ) : null}
      {choice === 'remove' && unsent > 0 ? (
        <Notice
          text={`Not backed up yet: ${count(unsent, 'change')}. Removing now loses what’s in there.`}
          tone="error"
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
