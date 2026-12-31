import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { useCallback } from 'react';
import { Linking, Platform } from 'react-native';
import { useAccount } from '@/data/status';
import { contact } from '@/legal/contact';
import { useAppNavigation } from '@/navigation/routes';
import { getCancelPlace, storeTitle } from '@/plus/storeName';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { usePageProblem } from '@/ui/usePageProblem';
import { words } from '@/words';
import { Question } from './Question';
import { useRestore } from './useRestore';

const system = Platform.OS === 'android' ? 'Android' : 'iOS';

/** They see it before they send it, and can take the last line out. */
const getAddress = (): string => {
  const subject = encodeURIComponent('Help with Oddquest');
  const body = encodeURIComponent(
    `\n\n\nOddquest ${nativeApplicationVersion} (${nativeBuildVersion}) on ${system} ${Platform.Version}`,
  );

  return `mailto:${contact.email}?subject=${subject}&body=${body}`;
};

/** What goes wrong most often and where to fix it, and how to reach us. */
export const HelpScreen = () => {
  const navigation = useAppNavigation();
  const { state } = useAccount();
  const { answer, isRestoring, restore } = useRestore();
  const { clearProblem, problem, showProblem } = usePageProblem<'noEmail'>();
  const isSignedIn = state === 'signedIn';

  const handleWrite = useCallback(async () => {
    clearProblem();

    try {
      await Linking.openURL(getAddress());
    } catch {
      showProblem('noEmail');
    }
  }, [clearProblem, showProblem]);

  const handleAccount = useCallback(() => {
    navigation.navigate(isSignedIn ? 'Account' : 'SignIn');
  }, [isSignedIn, navigation]);

  const handleReminder = useCallback(() => {
    navigation.navigate('Reminder');
  }, [navigation]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleWrite}
          title="Write to us"
        />
      }
      lead={`Not here, or it didn’t help? Write to us at ${contact.email}.`}
      title="Help"
    >
      {problem ? (
        <Notice
          text={`This phone has no email app. Write to ${contact.email} from anywhere else.`}
          tone="error"
        />
      ) : null}
      <Question
        action={{ onPress: restore, title: words.restore }}
        answer={
          isRestoring
            ? 'Looking for a plan you bought before…'
            : `${storeTitle} knows what you bought. Use the same store account as then, and restore it.`
        }
        title="I paid, but Oddquest+ isn’t on"
      >
        {answer ? (
          <Notice
            isNew
            text={answer.text}
            tone={answer.tone}
          />
        ) : null}
      </Question>
      <Question
        action={{
          onPress: handleAccount,
          title: isSignedIn ? 'Your account' : 'Sign in',
        }}
        answer="They come back when you sign in with the email address you used before. Photos stay on the phone they were added on."
        title="My days are gone"
      />
      <Question
        action={{ onPress: handleReminder, title: 'Daily reminder' }}
        answer="Your phone may be blocking it. The reminder’s page says so, and how to allow it."
        title="The reminder doesn’t come"
      />
      <Question
        answer={`You cancel in ${getCancelPlace()}, and keep Oddquest+ until the time you paid for ends. ${storeTitle} took the payment, so ask there first for your money back.`}
        title="I want to cancel, or my money back"
      />
    </Page>
  );
};
