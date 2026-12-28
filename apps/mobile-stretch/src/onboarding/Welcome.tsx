import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { ActionButton } from '@/ui/ActionButton';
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
        <ActionButton
          onPress={moveOn}
          title="Get started"
        />
      }
      lead="The first takes a minute. No sign-up."
      second={
        <ActionButton
          kind="quiet"
          onPress={handleSignIn}
          title="I already have an account"
        />
      }
      title="One small new thing a day, so your weeks stop blurring together"
    >
      <WideDay />
    </Page>
  );
};
