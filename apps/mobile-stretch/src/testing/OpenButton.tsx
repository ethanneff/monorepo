import { Button } from '@shared/components';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';

/** A small way into the test menu, for the You screen. */
export const OpenButton = () => {
  const navigation = useAppNavigation();

  const handlePress = useCallback(() => {
    navigation.navigate('TestMenu');
  }, [navigation]);

  return (
    <Button
      fitContent
      onPress={handlePress}
      title="Test menu"
      variant="link"
    />
  );
};
