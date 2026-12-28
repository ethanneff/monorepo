import { useCallback, useMemo, useState } from 'react';
import { track } from '@/analytics';
import {
  forgetCode,
  getSentCode,
  type SentCode,
  tryToSync,
} from '@/data/account';
import { getStartState } from '@/navigation/getStartState';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { CodeStep } from './CodeStep';
import { EmailStep } from './EmailStep';
import { SignedInStep } from './SignedInStep';

const isNewHere = (): boolean =>
  useStretch.getState().onboarding.finishedAt === undefined;

/** An email address, then the code sent to it, and then the person's days. */
export const SignInScreen = () => {
  const navigation = useAppNavigation();
  const [sent, setSent] = useState<SentCode | undefined>(getSentCode);
  const [email, setEmail] = useState(sent?.email ?? '');
  const [result, setResult] = useState<'done' | 'waiting'>();
  // Signing in can finish onboarding, so this is how it was before.
  const isFirstVisit = useMemo(() => isNewHere(), []);

  const moveOn = useCallback(() => {
    const { actions, onboarding } = useStretch.getState();

    // Welcome offers to sign in, and that is done.
    if (isNewHere() && onboarding.step === 'welcome') {
      track('onboarding_step_finished', { step: 'welcome' });
      actions.goToStep('interests');
    }

    navigation.reset(getStartState());
  }, [navigation]);

  const handleSignedIn = useCallback(
    (next: 'done' | 'waiting') => {
      if (!isFirstVisit) {
        navigation.replace('Account');
      } else if (next === 'done' && !isNewHere()) {
        moveOn();
      } else {
        setResult(next);
      }
    },
    [isFirstVisit, moveOn, navigation],
  );

  const handleRetry = useCallback(async () => {
    handleSignedIn(await tryToSync());
  }, [handleSignedIn]);

  const handleOtherEmail = useCallback(() => {
    forgetCode();
    setSent(undefined);
  }, []);

  if (result) {
    return (
      <SignedInStep
        onContinue={moveOn}
        onRetry={handleRetry}
        result={result}
      />
    );
  }

  return sent ? (
    <CodeStep
      onOtherEmail={handleOtherEmail}
      onSent={setSent}
      onSignedIn={handleSignedIn}
      sent={sent}
    />
  ) : (
    <EmailStep
      email={email}
      isFirstVisit={isFirstVisit}
      onChange={setEmail}
      onSent={setSent}
    />
  );
};
