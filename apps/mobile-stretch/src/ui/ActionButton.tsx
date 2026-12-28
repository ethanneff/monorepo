import { Touchable, useTheme } from '@shared/components';
// The shared package has no wrapper for this one.
// eslint-disable-next-line no-restricted-imports
import { ActivityIndicator } from 'react-native';
import { Words } from './Words';

type Properties = {
  readonly disabled?: boolean;
  /** One `main` action on a screen. `quiet` goes under it. */
  readonly kind?: 'main' | 'quiet';
  readonly loading?: boolean;
  readonly onPress: () => void;
  /** What happens, such as "Save this day". */
  readonly title: string;
};

export const ActionButton = ({
  disabled = false,
  kind = 'main',
  loading = false,
  onPress,
  title,
}: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const isMain = kind === 'main';
  const color = isMain ? 'primaryForeground' : 'primary';

  return (
    <Touchable
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: disabled || loading }}
      activeOpacity={0.7}
      disabled={disabled || loading}
      onPress={onPress}
      style={{
        alignItems: 'center',
        backgroundColor: isMain ? colors.primary : undefined,
        borderRadius: borderRadius.$9999,
        justifyContent: 'center',
        minHeight: isMain ? spacing.$56 : spacing.$48,
        opacity: disabled ? 0.5 : 1,
        paddingHorizontal: isMain ? spacing.$32 : spacing.$8,
        paddingVertical: spacing.$8,
      }}
    >
      {loading ? (
        <ActivityIndicator
          color={colors[color]}
          style={{ position: 'absolute' }}
        />
      ) : null}
      <Words
        color={color}
        size="action"
        style={{ opacity: loading ? 0 : 1 }}
        textAlign="center"
        title={title}
      />
    </Touchable>
  );
};
