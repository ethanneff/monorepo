import { Icon, Touchable, useTheme } from '@shared/components';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useAppNavigation } from '@/navigation/routes';
import { icons, iconSizes } from '@/ui/icons';

/** Where every other screen has its back button. */
export const CloseButton = () => {
  const { colors, spacing } = useTheme();
  // An iPhone draws a circle around it, and the room to tap goes past that. On
  // Android nothing past its edges can be tapped, or found by a screen reader.
  const isAndroid = Platform.OS === 'android';
  const size = isAndroid ? spacing.$48 : spacing.$36;
  const navigation = useAppNavigation();

  const handlePress = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return (
    <Touchable
      accessibilityLabel="Close"
      accessibilityRole="button"
      activeOpacity={0.6}
      hitSlop={isAndroid ? undefined : spacing.$8}
      onPress={handlePress}
      style={{
        // The cross starts where the page does.
        alignItems: isAndroid ? 'flex-start' : 'center',
        height: size,
        justifyContent: 'center',
        paddingLeft: isAndroid ? spacing.$8 : 0,
        width: size,
      }}
    >
      <Icon
        color={colors.foreground}
        name={icons.close}
        size={iconSizes.medium}
      />
    </Touchable>
  );
};
