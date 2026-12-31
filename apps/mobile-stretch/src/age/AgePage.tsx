import { useCallback, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { contact } from '@/legal/contact';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { TextAction } from '@/ui/TextAction';
import { usePageProblem } from '@/ui/usePageProblem';
import { Words } from '@/ui/Words';
import { refreshAge, useAge } from './age';
import { getAgeText } from './ageText';

type Properties = { readonly answer: 'minor' | 'unverified' };

/** Opens Google Play itself. A web address can open in the browser. */
const GOOGLE_PLAY = 'market://details?id=com.eneff.oddquest';

/** In place of the whole app, for someone the law or our terms keep out. */
export const AgePage = ({ answer }: Properties) => {
  const { isAsking } = useAge();
  const hasDays = useStretch(({ entries }) => Object.keys(entries).length > 0);
  const [hasChecked, setHasChecked] = useState(false);
  const { problem, showProblem } = usePageProblem();
  const text = getAgeText(answer, Platform.OS === 'android');

  const handleCheck = useCallback(async () => {
    setHasChecked(false);
    await refreshAge();
    // Whoever gets in never sees this.
    setHasChecked(true);
  }, []);

  const handleStore = useCallback(async () => {
    try {
      await Linking.openURL(GOOGLE_PLAY);
    } catch {
      showProblem('Google Play didn’t open. Open it yourself, then come back.');
    }
  }, [showProblem]);

  const handleWrite = useCallback(async () => {
    try {
      await Linking.openURL(`mailto:${contact.email}?subject=Oddquest`);
    } catch {
      showProblem(
        `This phone has no email app. The address is ${contact.email}.`,
      );
    }
  }, [showProblem]);

  const isMinor = answer === 'minor';

  return (
    <Page
      footer={
        <ActionButton
          loading={isAsking}
          onPress={isMinor ? handleCheck : handleStore}
          title={text.action}
        />
      }
      lead={text.lead}
      second={
        isMinor ? undefined : (
          <ActionButton
            kind="quiet"
            loading={isAsking}
            onPress={handleCheck}
            title="Check again"
          />
        )
      }
      title={text.title}
    >
      <Words title={text.body} />
      {hasDays ? (
        <Words title="What you saved in Oddquest is still here. Write to us if you want it, or want it deleted." />
      ) : null}
      <TextAction
        onPress={handleWrite}
        title="Write to us"
      />
      {hasChecked && !isAsking ? (
        <Notice
          isNew
          text="Nothing has changed yet. It can take a few minutes."
        />
      ) : null}
      {problem ? (
        <Notice
          isNew
          text={problem}
          tone="error"
        />
      ) : null}
    </Page>
  );
};
