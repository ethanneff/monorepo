import { Touchable, useTheme } from '@shared/components';
import { spacing } from '@shared/utils';
// The shared package has no wrapper for this one.
// eslint-disable-next-line no-restricted-imports
import { ActivityIndicator } from 'react-native';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly disabled?: boolean;
  /**
  One `main` action on a screen. `quiet` goes under it. `choice` is one of a few
  answers that weigh the same. `destructive` loses something, in a `ConfirmBox`.
  */
  readonly kind?: 'choice' | 'destructive' | 'main' | 'quiet';
  readonly loading?: boolean;
  readonly onPress: () => void;
  /** What happens, such as "Save this day". */
  readonly title: string;
};

const textColors = {
  choice: 'primary',
  destructive: 'destructive',
  main: 'primaryForeground',
  quiet: 'primary',
} as const;

/**
Most that fits: "Delete my account" shares a line with "Keep it" on a phone 360
wide, and two choices share a box.
*/
const sides = {
  choice: spacing.$8,
  destructive: spacing.$16,
  main: spacing.$32,
  quiet: spacing.$8,
};

export const ActionButton = ({
  disabled = false,
  kind = 'main',
  loading = false,
  onPress,
  title,
}: Properties) => {
  const { borderRadius, colors } = useTheme();
  const { isShort } = useTextSize();
  const isMain = kind === 'main';
  const color = textColors[kind];
  const hasEdge = kind === 'choice' || kind === 'destructive';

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
        borderColor: hasEdge ? colors[color] : undefined,
        borderRadius: borderRadius.$9999,
        borderWidth: hasEdge ? 1.5 : 0,
        justifyContent: 'center',
        minHeight: isMain && !isShort ? spacing.$56 : spacing.$48,
        opacity: disabled ? 0.5 : 1,
        paddingHorizontal: sides[kind],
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
        size={kind === 'choice' ? 'strong' : 'action'}
        style={{ opacity: loading ? 0 : 1 }}
        textAlign="center"
        title={title}
      />
    </Touchable>
  );
};
