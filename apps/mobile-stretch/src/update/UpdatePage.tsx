import { hide } from 'expo-splash-screen';
import { useCallback, useEffect } from 'react';
import { Linking } from 'react-native';
import { contact } from '@/legal/contact';
import { storeName } from '@/plus/storeName';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { TextAction } from '@/ui/TextAction';
import { usePageProblem } from '@/ui/usePageProblem';
import { type Update } from './types';
import { useStoreLink } from './useStoreLink';

/** In place of the whole app, once this version can no longer be used. */
export const UpdatePage = ({ update }: { readonly update: Update }) => {
  const { openStore, problem } = useStoreLink(update.storeUrl);
  const { problem: mailProblem, showProblem } = usePageProblem();

  // Navigation does it otherwise, which is not there when the app opens here.
  useEffect(() => {
    hide();
  }, []);

  const handleWrite = useCallback(async () => {
    try {
      await Linking.openURL(`mailto:${contact.email}?subject=Oddquest`);
    } catch {
      showProblem(
        `This phone has no email app. The address is ${contact.email}.`,
      );
    }
  }, [showProblem]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={openStore}
          title={`Open ${storeName}`}
        />
      }
      lead="This version is too old to go on with. The update is free, and everything you saved stays on this phone."
      title="Time to update Oddquest"
    >
      <TextAction
        onPress={handleWrite}
        title="Write to us"
      />
      {[problem, mailProblem].map((text) =>
        text === undefined ? null : (
          <Notice
            key={text}
            text={text}
            tone="error"
          />
        ),
      )}
    </Page>
  );
};
