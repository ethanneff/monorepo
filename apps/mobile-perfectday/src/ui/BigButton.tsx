import { Touchable, useTheme } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { radius } from '@/theme';
import { Words } from './Words';

const tones = {
  danger: { back: 'card', edge: 'destructive', text: 'destructive' },
  line: { back: 'card', edge: 'input', text: 'foreground' },
  navy: { back: 'foreground', edge: 'foreground', text: 'card' },
  quiet: { back: 'transparent', edge: 'transparent', text: 'foreground' },
  yellow: { back: 'primary', edge: 'primary', text: 'primaryForeground' },
} satisfies Record<string, Record<'back' | 'edge' | 'text', ColorName>>;

type Properties = {
  readonly disabled?: boolean;
  /** Says more to a screen reader than the button shows. */
  readonly hint?: string;
  readonly label: string;
  readonly onPress: () => void;
  readonly small?: boolean;
  readonly tone?: keyof typeof tones;
};

export const BigButton = ({
  disabled = false,
  hint,
  label,
  onPress,
  small = false,
  tone = 'yellow',
}: Properties) => {
  const { colors } = useTheme();
  const { back, edge, text } = tones[tone];

  return (
    <Touchable
      accessibilityLabel={hint ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        alignItems: 'center',
        backgroundColor: colors[back],
        borderColor: colors[edge],
        borderRadius: radius.round,
        borderWidth: 1.5,
        justifyContent: 'center',
        minHeight: small ? 48 : 56,
        minWidth: 48,
        opacity: disabled ? 0.45 : 1,
        paddingHorizontal: small ? 16 : 20,
        paddingVertical: 8,
      }}
    >
      <Words
        align="center"
        color={text}
        strong
        title={label}
        variant={small ? 'note' : 'label'}
      />
    </Touchable>
  );
};
