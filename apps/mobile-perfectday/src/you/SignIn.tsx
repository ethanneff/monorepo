import { View } from '@shared/components';
import { useCallback, useState } from 'react';
import { sendCode, signIn, tryToSync } from '@/data/account';
import { useAppNavigation } from '@/navigation/routes';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Field } from '@/ui/Field';
import { Page } from '@/ui/Page';
import { Panel } from '@/ui/Panel';
import { Words } from '@/ui/Words';
import { SignedIn } from './SignedIn';
import { useTask } from './useTask';

/** Codes have 8 digits. The fixed one that app stores review with has 6. */
const SHORTEST = 6;
const LONGEST = 10;

/** Signs in with a code by email. There is no password. */
export const SignInScreen = () => {
  const navigation = useAppNavigation();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string>();
  const [found, setFound] = useState<'empty' | 'waiting'>();
  const { isBusy, problem, run } = useTask();

  const ask = useCallback(() => {
    run(async () => {
      const address = email.trim();

      await sendCode(address);
      setSentTo(address);
    });
  }, [email, run]);
  const open = useCallback(
    (result: 'done' | 'waiting') => {
      if (Object.hasOwn(useDay.getState().profiles, ME)) {
        navigation.reset({ routes: [{ name: 'Tabs' }] });

        return;
      }

      // Only an account that was read to the end is known to be empty.
      setFound(result === 'done' ? 'empty' : 'waiting');
    },
    [navigation],
  );
  const enter = useCallback(() => {
    run(async () => {
      open(await signIn(sentTo ?? '', code.trim()));
    });
  }, [code, open, run, sentTo]);
  const retry = useCallback(() => {
    run(async () => {
      open(await tryToSync());
    });
  }, [open, run]);
  const startOver = useCallback(() => {
    setSentTo(undefined);
    setCode('');
  }, []);
  const begin = useCallback(() => {
    navigation.reset({ routes: [{ name: 'FirstVisit' }] });
  }, [navigation]);

  if (found) {
    return (
      <SignedIn
        found={found}
        isBusy={isBusy}
        onBegin={begin}
        onRetry={retry}
      />
    );
  }

  return (
    <Page
      footer={
        sentTo === undefined ? (
          <BigButton
            disabled={isBusy || !email.includes('@')}
            label={isBusy ? 'Sending…' : 'Email me a code'}
            onPress={ask}
          />
        ) : (
          <View gap={4}>
            <BigButton
              disabled={isBusy || code.trim().length < SHORTEST}
              label={isBusy ? 'Signing in…' : 'Sign in'}
              onPress={enter}
            />
            <BigButton
              label="Use another address"
              onPress={startOver}
              small
              tone="quiet"
            />
          </View>
        )
      }
      header={
        <View gap={4}>
          <Words
            title="Back up your days"
            variant="hero"
          />
          <Words
            title={
              sentTo === undefined
                ? 'Sign in with your email. Your blocks and days follow you to a new phone.'
                : `We sent a code to ${sentTo}.`
            }
          />
        </View>
      }
    >
      {sentTo === undefined ? (
        <Field
          complete="email"
          hint="you@example.com"
          key="email"
          keyboard="email-address"
          label="Email"
          length={254}
          onChange={setEmail}
          onSubmit={ask}
          start={email}
        />
      ) : (
        <Field
          complete="one-time-code"
          hint="12345678"
          key="code"
          keyboard="number-pad"
          label="Code from the email"
          length={LONGEST}
          onChange={setCode}
          onSubmit={enter}
        />
      )}
      {problem === undefined ? null : (
        <Panel
          detail={problem}
          tone="chart3"
        />
      )}
      <Words
        color="mutedForeground"
        title="Only you can read what you back up. It is never used for ads."
        variant="note"
      />
    </Page>
  );
};
