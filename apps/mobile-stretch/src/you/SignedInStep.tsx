import { useCallback, useState } from 'react';
import { FocusedTitle } from '@/onboarding/FocusedTitle';
import { ActionButton } from '@/ui/ActionButton';
import { FooterActions } from '@/ui/FooterActions';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';

type Properties = {
  readonly onContinue: () => void;
  readonly onRetry: () => Promise<void>;
  readonly result: 'done' | 'waiting';
};

/** For someone new to this phone whose days did not come, or don't exist yet. */
export const SignedInStep = ({ onContinue, onRetry, result }: Properties) => {
  const [isTrying, setIsTrying] = useState(false);

  const handleRetry = useCallback(async () => {
    setIsTrying(true);
    await onRetry();
    setIsTrying(false);
  }, [onRetry]);

  return result === 'waiting' ? (
    <Page
      footer={
        <FooterActions
          main={
            <ActionButton
              loading={isTrying}
              onPress={handleRetry}
              title="Try again"
            />
          }
          second={
            <ActionButton
              disabled={isTrying}
              kind="quiet"
              onPress={onContinue}
              title="Start without them for now"
            />
          }
        />
      }
    >
      <FocusedTitle title="You’re signed in" />
      <Notice
        text="We couldn’t reach your saved days yet. They’re safe in your account, and appear here once you’re connected."
        tone="offline"
      />
    </Page>
  ) : (
    <Page
      footer={
        <ActionButton
          onPress={onContinue}
          title="Let’s start"
        />
      }
    >
      <FocusedTitle title="You’re signed in" />
      <Words
        color="mutedForeground"
        title="Nothing is saved in this account yet. What you do from now on is backed up."
      />
    </Page>
  );
};
