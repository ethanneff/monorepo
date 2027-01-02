import { Text } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { type TextStyle } from 'react-native';
import { fonts } from '@/theme';

const styles = {
  body: { fontSize: 17, lineHeight: 24 },
  hero: { fontSize: 30, lineHeight: 34 },
  label: { fontSize: 18, lineHeight: 24 },
  note: { fontSize: 15, lineHeight: 21 },
  section: { fontSize: 22, lineHeight: 28 },
} satisfies Record<string, TextStyle>;

/** Headings are large already. More would break their words apart. */
const MOST_HEADING = 1.5;
const MOST_TEXT = 2.2;
const MOST_FIT = 1.3;

type Properties = {
  readonly align?: TextStyle['textAlign'];
  readonly color?: ColorName;
  /** Keeps its size in a place that can't grow, such as a day in a calendar. */
  readonly fits?: boolean;
  readonly grow?: boolean;
  /** Stays on one line, in smaller letters if it has to. */
  readonly isLine?: boolean;
  readonly strong?: boolean;
  readonly title: string;
  readonly variant?: keyof typeof styles;
};

/** All text in the app. `hero` and `section` are headings. */
export const Words = ({
  align,
  color,
  fits = false,
  grow = false,
  isLine = false,
  strong = false,
  title,
  variant = 'body',
}: Properties) => {
  const isHeading = variant === 'hero' || variant === 'section';

  const most = isHeading ? MOST_HEADING : MOST_TEXT;
  const weight = strong ? '600' : '400';

  return (
    <Text
      accessibilityRole={isHeading ? 'header' : undefined}
      adjustsFontSizeToFit={isLine}
      color={color}
      maxFontSizeMultiplier={fits ? MOST_FIT : most}
      numberOfLines={isLine ? 1 : undefined}
      style={{
        ...styles[variant],
        fontFamily: isHeading ? fonts.headings.bold : fonts.body.regular,
        fontWeight: isHeading ? '700' : weight,
        ...(grow && { flex: 1 }),
        letterSpacing: 0,
      }}
      textAlign={align}
      title={title}
      variant={isHeading ? 'h3' : 'p'}
    />
  );
};
