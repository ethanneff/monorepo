import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useRef, useState } from 'react';
import { now } from '@/clock';
import { sendCode, type SentCode, signIn } from '@/data/account';
import { count } from '@/today/count';
import { ActionButton } from '@/ui/ActionButton';
import { Announcement } from '@/ui/Announcement';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';
import { Field } from './Field';
import { CODE_LENGTH, explain, readCode, RESEND_MS } from './signInText';
import { useCountdown } from './useCountdown';
import { useProblem } from './useProblem';

type Properties = {
  readonly onOtherEmail: () => void;
  readonly onSent: (sent: SentCode) => void;
  readonly onSignedIn: (result: 'done' | 'waiting') => void;
  readonly sent: SentCode;
};

export const CodeStep = ({
  onOtherEmail,
  onSent,
  onSignedIn,
  sent,
}: Properties) => {
  const [code, setCode] = useState('');
  const { clearProblem, problem, showProblem } = useProblem();
  const [task, setTask] = useState<'checking' | 'sending'>();
  const [isResent, setIsResent] = useState(false);
  const isBusyRef = useRef(false);
  const seconds = useCountdown(sent.sentAt, RESEND_MS);

  const release = useCallback(() => {
    isBusyRef.current = false;
    setTask(undefined);
  }, []);

  const run = useCallback(
    async (next: 'checking' | 'sending', work: () => Promise<void>) => {
      if (isBusyRef.current) {
        return;
      }

      isBusyRef.current = true;
      clearProblem();
      setIsResent(false);
      setTask(next);

      try {
        await work();
      } catch (error) {
        showProblem(explain(error, sent, now()));
      }

      release();
    },
    [clearProblem, release, sent, showProblem],
  );

  const check = useCallback(
    (typed: string) =>
      run('checking', async () => {
        onSignedIn(await signIn(sent.email, typed));
      }),
    [onSignedIn, run, sent],
  );

  const handleChange = useCallback(
    (text: string) => {
      // Turning the field off instead would close the keyboard.
      if (isBusyRef.current) {
        return;
      }

      // A full code was refused, so what comes after it starts a new one.
      const isNew = code.length === CODE_LENGTH && text.startsWith(code);
      const next = readCode(isNew ? text.slice(CODE_LENGTH) : text);

      setCode(next);
      clearProblem();

      if (next !== code && next.length === CODE_LENGTH) {
        void check(next);
      }
    },
    [check, clearProblem, code],
  );

  const handleCheck = useCallback(() => {
    if (code.length === CODE_LENGTH) {
      void check(code);
    } else {
      showProblem(`The code has ${CODE_LENGTH} digits. Check the email again.`);
    }
  }, [check, code, showProblem]);

  const handleResend = useCallback(
    () =>
      run('sending', async () => {
        onSent(await sendCode(sent.email));
        setCode('');
        setIsResent(true);
      }),
    [onSent, run, sent],
  );

  return (
    <Page
      footer={
        <Fragment>
          <ActionButton
            disabled={task === 'sending'}
            loading={task === 'checking'}
            onPress={handleCheck}
            title="Sign in"
          />
          {seconds > 0 ? (
            <View
              justifyContent="center"
              minHeight={spacing.$48}
            >
              <Words
                color="mutedForeground"
                textAlign="center"
                title={`You can send a new code in ${count(seconds, 'second')}`}
              />
            </View>
          ) : (
            <ActionButton
              disabled={task === 'checking'}
              kind="quiet"
              loading={task === 'sending'}
              onPress={handleResend}
              title="Send a new code"
            />
          )}
        </Fragment>
      }
      lead={`We sent a code to ${sent.email}. It can take a minute, and it may be in your spam.`}
      title="Check your email"
    >
      <Field
        autoComplete="one-time-code"
        isCode
        keyboardType="number-pad"
        label="Code"
        onChange={handleChange}
        textContentType="oneTimeCode"
        value={code}
      />
      {problem ? (
        <Notice
          text={problem}
          tone="error"
        />
      ) : null}
      {task === 'checking' ? (
        <Fragment>
          <Announcement text="Signing in and bringing your days here" />
          <Words title="Signing in and bringing your days here…" />
        </Fragment>
      ) : null}
      {isResent ? (
        <Notice text="We sent a new code. The old one no longer works." />
      ) : null}
      <TextAction
        onPress={onOtherEmail}
        title="Use another email address"
      />
    </Page>
  );
};
