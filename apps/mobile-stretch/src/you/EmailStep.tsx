import { now } from '@shared/time';
import { useCallback, useState } from 'react';
import { sendCode, type SentCode } from '@/data/account';
import { useAccount } from '@/data/status';
import { ActionButton } from '@/ui/ActionButton';
import { Field } from '@/ui/Field';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { explain, isEmail, NOT_AN_EMAIL } from './signInText';
import { useProblem } from './useProblem';
import { WhatIsKept } from './WhatIsKept';

type Properties = {
  readonly email: string;
  readonly isFirstVisit: boolean;
  /** After the page for the code. */
  readonly isNew?: boolean;
  readonly onChange: (email: string) => void;
  readonly onSent: (sent: SentCode) => void;
};

export const EmailStep = ({
  email,
  isFirstVisit,
  isNew,
  onChange,
  onSent,
}: Properties) => {
  const { state } = useAccount();
  const [isSending, setIsSending] = useState(false);
  const { clearProblem, problem, showProblem } = useProblem();

  const handleChange = useCallback(
    (text: string) => {
      clearProblem();
      onChange(text);
    },
    [clearProblem, onChange],
  );

  const handleSend = useCallback(async () => {
    if (isSending) {
      return;
    }

    const address = email.trim();

    if (!isEmail(address)) {
      showProblem(NOT_AN_EMAIL);

      return;
    }

    clearProblem();
    setIsSending(true);

    try {
      onSent(await sendCode(address));
    } catch (error) {
      showProblem(explain(error, undefined, now()));
      setIsSending(false);
    }
  }, [clearProblem, email, isSending, onSent, showProblem]);

  return (
    <Page
      footer={
        <ActionButton
          loading={isSending}
          onPress={handleSend}
          title="Email me a code"
        />
      }
      isNew={isNew}
      lead={`We’ll email you a code, so there’s no password.${isFirstVisit || state === 'ended' ? '' : ' The days on this phone join your account.'}`}
      title={isFirstVisit ? 'Welcome back' : 'Back up your days'}
    >
      {state === 'ended' ? (
        <Notice text="Use the email address you had before to keep going with the days on this phone. With another one, they’re put away until you’re back." />
      ) : null}
      <Field
        autoComplete="email"
        error={problem}
        keyboardType="email-address"
        label="Email address"
        onChange={handleChange}
        onSubmitEditing={handleSend}
        placeholder="you@example.com"
        returnKeyType="send"
        textContentType="emailAddress"
        value={email}
      />
      <WhatIsKept />
    </Page>
  );
};
