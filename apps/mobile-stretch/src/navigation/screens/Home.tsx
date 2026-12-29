import { type NavigationProp, useNavigation } from '@react-navigation/native';
import { Button, Text, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { config } from '@/config';

export const HomeScreen = () => {
  const navigation = useNavigation<NavigationProp<{ Services: undefined }>>();

  const handleServices = useCallback(() => {
    navigation.navigate('Services');
  }, [navigation]);

  return (
    <View
      alignItems="center"
      flex={1}
      gap={spacing.$24}
      justifyContent="center"
      padding={spacing.$24}
    >
      <Text
        textAlign="center"
        title="Edit src/navigation/screens/Home.tsx to edit this screen."
      />
      {config.environment === 'production' ? null : (
        <Button
          onPress={handleServices}
          title="Check services"
          variant="outline"
        />
      )}
    </View>
  );
};
