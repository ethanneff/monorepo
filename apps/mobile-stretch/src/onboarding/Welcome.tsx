import { useAccount } from '@/data/status';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { useRestore } from '@/you/useRestore';
import { Returning } from './Returning';
import { useStep } from './useStep';
import { WideDay } from './WideDay';

const describeAccount = (email?: string): string => {
  const name = email === undefined ? '' : ` as ${email}`;

  return `You’re signed in${name}, so your days are backed up.`;
};

export const WelcomeScreen = () => {
  const { email, state } = useAccount();
  const { answer, isRestoring, restore } = useRestore();
  const moveOn = useStep('welcome');
  const isSignedIn = state === 'signedIn';

  return (
    <Page
      footer={
        <ActionButton
          onPress={moveOn}
          title="Get started"
        />
      }
      lead={
        isSignedIn
          ? describeAccount(email)
          : 'First challenge: one minute. No sign-up.'
      }
      second={
        <Returning
          isRestoring={isRestoring}
          isSignedIn={isSignedIn}
          onRestore={restore}
        />
      }
      title="One small side quest a day, so your weeks stop blurring together"
    >
      {answer ? (
        <Notice
          isNew
          text={answer.text}
          tone={answer.tone}
        />
      ) : null}
      <WideDay />
    </Page>
  );
};
