'use client';

import { useCallback } from 'react';
// eslint-disable-next-line no-restricted-imports
import { Pressable, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '../Icon/Icon';
import { Text } from '../Text/Text';
import { getTapSize } from '../Theme/getTapSize';
import { useTheme } from '../Theme/useTheme';
import { View } from '../View/View';

type Properties = {
  readonly checked: boolean;
  readonly icon?: IconName;
  readonly layout?: 'row' | 'tile';
  readonly onPress: () => void;
  /** `radio` when only one can be chosen, `checkbox` when several can. */
  readonly role: 'checkbox' | 'radio';
  readonly title: string;
};

const marks: Record<
  Properties['role'],
  { checked: IconName; unchecked: IconName }
> = {
  checkbox: {
    checked: 'checkbox-marked',
    unchecked: 'checkbox-blank-outline',
  },
  radio: { checked: 'radiobox-marked', unchecked: 'radiobox-blank' },
};

export const Choice = ({
  checked,
  icon,
  layout = 'row',
  onPress,
  role,
  title,
}: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const tapSize = getTapSize();
  const isTile = layout === 'tile';
  const foreground = checked ? 'accentForeground' : 'cardForeground';

  const handleStyle = useCallback(
    ({ pressed }: { pressed: boolean }): ViewStyle => ({
      backgroundColor: checked ? colors.accent : colors.card,
      borderColor: checked ? colors.primary : colors.border,
      borderRadius: borderRadius.$16,
      borderWidth: 1.5,
      gap: spacing.$8,
      justifyContent: 'center',
      minHeight: tapSize,
      minWidth: tapSize,
      opacity: pressed ? 0.6 : 1,
      padding: spacing.$12,
    }),
    [borderRadius, checked, colors, spacing, tapSize],
  );

  const label = (
    <Text
      color={foreground}
      style={isTile ? undefined : { flex: 1 }}
      title={title}
    />
  );

  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole={role}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={handleStyle}
    >
      <View
        alignItems="center"
        flexDirection="row"
        gap={spacing.$12}
        justifyContent={icon ? 'space-between' : 'flex-end'}
      >
        {icon ? (
          <Icon
            color={colors[foreground]}
            name={icon}
            size={24}
          />
        ) : null}
        {isTile ? null : label}
        <Icon
          color={checked ? colors.primary : colors.mutedForeground}
          name={marks[role][checked ? 'checked' : 'unchecked']}
          size={24}
        />
      </View>
      {isTile ? label : null}
    </Pressable>
  );
};
