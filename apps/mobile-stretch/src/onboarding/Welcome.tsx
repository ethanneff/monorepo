import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { ActionButton } from '@/ui/ActionButton';
import { FooterActions } from '@/ui/FooterActions';
import { Page } from '@/ui/Page';
import { useStep } from './useStep';
import { WideDay } from './WideDay';

export const WelcomeScreen = () => {
  const navigation = useAppNavigation();
  const moveOn = useStep('welcome');

  const handleSignIn = useCallback(() => {
    navigation.navigate('SignIn');
  }, [navigation]);

  return (
    <Page
      footer={
        <FooterActions
          main={
            <ActionButton
              onPress={moveOn}
              title="Get started"
            />
          }
          second={
            <ActionButton
              kind="quiet"
              onPress={handleSignIn}
              title="I already have an account"
            />
          }
        />
      }
      lead="The first takes a minute. No sign-up."
      title="One small new thing a day, so your weeks stop blurring together"
    >
      <WideDay />
    </Page>
  );
};
