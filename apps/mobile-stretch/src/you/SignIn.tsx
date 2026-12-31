import { usePreventRemove } from '@react-navigation/native';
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
import { usePermission } from '@/permission';
import { useStretch } from '@/store/store';
import { CodeStep } from './CodeStep';
import { EmailStep } from './EmailStep';
import { ReminderStep } from './ReminderStep';
import { SignedInStep } from './SignedInStep';

const isNewHere = (): boolean =>
  useStretch.getState().onboarding.finishedAt === undefined;

/** An email address, then the code sent to it, and then the person's days. */
export const SignInScreen = () => {
  const navigation = useAppNavigation();
  const [sent, setSent] = useState<SentCode | undefined>(getSentCode);
  const [email, setEmail] = useState(sent?.email ?? '');
  const [isEmailAgain, setIsEmailAgain] = useState(false);
  const { permission } = usePermission();
  const [result, setResult] = useState<'done' | 'reminder' | 'waiting'>();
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

  // Behind this is the first visit, which is over once their days are here.
  usePreventRemove(result !== undefined, ({ data: { action } }) => {
    const isBack = action.type === 'GO_BACK' || action.type === 'POP';

    if (isBack && !isNewHere()) {
      moveOn();
    } else {
      navigation.dispatch(action);
    }
  });

  const handleSignedIn = useCallback(
    (next: 'done' | 'waiting') => {
      if (!isFirstVisit) {
        navigation.replace('Account');
      } else if (next === 'done' && !isNewHere()) {
        // It came along with their days, and nothing says that it won't come.
        // Someone can have gone back meanwhile, and then nobody sees the question.
        if (
          permission === 'unasked' &&
          useStretch.getState().reminder &&
          navigation.isFocused()
        ) {
          setResult('reminder');
        } else {
          moveOn();
        }
      } else {
        setResult(next);
      }
    },
    [isFirstVisit, moveOn, navigation, permission],
  );

  const handleRetry = useCallback(async () => {
    handleSignedIn(await tryToSync());
  }, [handleSignedIn]);

  const handleOtherEmail = useCallback(() => {
    forgetCode();
    setSent(undefined);
    setIsEmailAgain(true);
  }, []);

  if (result === 'reminder') {
    return <ReminderStep onContinue={moveOn} />;
  }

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
      isNew={isEmailAgain}
      onChange={setEmail}
      onSent={setSent}
    />
  );
};
