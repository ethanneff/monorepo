import { Text } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { type TextStyle } from 'react-native';
import { gradientForeground, headingDigits } from '@/theme';
import { useTextSize } from './useTextSize';

type Properties = {
  readonly color?: ColorName;
  readonly isOnGradient?: boolean;
  readonly lines?: number;
  readonly size?: keyof typeof sizes;
  readonly style?: TextStyle;
  readonly textAlign?: TextStyle['textAlign'];
  readonly title: string;
};

// `most` is how many times larger it may get before a long word would no longer
// fit on a small phone. At the largest text a title is still larger than a
// section, a section than the text under it, and that than a detail.
const sizes = {
  action: { fontSize: 17, lineHeight: 24, most: 1.7, variant: 'small' },
  body: { fontSize: 16, lineHeight: 24, most: 2, variant: 'p' },
  challenge: { fontSize: 28, lineHeight: 35, most: 1.35, variant: 'h3' },
  challengeMedium: { fontSize: 30, lineHeight: 37, most: 1.25, variant: 'h3' },
  challengeShort: { fontSize: 34, lineHeight: 41, most: 1.15, variant: 'h3' },
  detail: { fontSize: 14, lineHeight: 20, most: 2, variant: 'muted' },
  meter: { fontSize: 56, lineHeight: 60, most: 1.3, variant: 'small' },
  meterSmall: { fontSize: 22, lineHeight: 26, most: 1.7, variant: 'small' },
  number: { fontSize: 34, lineHeight: 40, most: 1.6, variant: 'small' },
  section: { fontSize: 20, lineHeight: 26, most: 1.95, variant: 'h4' },
  strong: { fontSize: 16, lineHeight: 22, most: 2, variant: 'small' },
  title: { fontSize: 32, lineHeight: 38, most: 1.4, variant: 'h1' },
} as const;

/** One line of the app's type. Everything in the kit is set in these sizes. */
export const Words = ({
  color,
  isOnGradient = false,
  lines,
  size = 'body',
  style,
  textAlign,
  title,
}: Properties) => {
  const { fit } = useTextSize();
  const { fontSize, lineHeight, most, variant } = sizes[size];

  return (
    <Text
      color={color ?? (size === 'detail' ? 'mutedForeground' : 'foreground')}
      numberOfLines={lines}
      style={{
        ...fit(fontSize, lineHeight, most),
        ...(variant.startsWith('h') && headingDigits),
        ...(isOnGradient && { color: gradientForeground }),
        ...style,
      }}
      textAlign={textAlign}
      title={title}
      variant={variant}
    />
  );
};
