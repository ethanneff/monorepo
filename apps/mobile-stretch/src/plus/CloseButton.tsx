import { Icon, Touchable, useTheme } from '@shared/components';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';

/** Where every other screen has its back button. */
export const CloseButton = () => {
  const { colors, spacing } = useTheme();
  const navigation = useAppNavigation();

  const handlePress = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return (
    <Touchable
      accessibilityLabel="Close"
      accessibilityRole="button"
      activeOpacity={0.6}
      hitSlop={spacing.$8}
      onPress={handlePress}
      style={{
        alignItems: 'center',
        height: spacing.$36,
        justifyContent: 'center',
        width: spacing.$36,
      }}
    >
      <Icon
        color={colors.foreground}
        name="close"
        size={24}
      />
    </Touchable>
  );
};
