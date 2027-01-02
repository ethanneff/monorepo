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

type Properties = {
  readonly align?: TextStyle['textAlign'];
  readonly color?: ColorName;
  readonly grow?: boolean;
  readonly strong?: boolean;
  readonly title: string;
  readonly variant?: keyof typeof styles;
};

/** All text in the app. `hero` and `section` are headings. */
export const Words = ({
  align,
  color,
  grow = false,
  strong = false,
  title,
  variant = 'body',
}: Properties) => {
  const isHeading = variant === 'hero' || variant === 'section';

  const weight = strong ? '600' : '400';

  return (
    <Text
      accessibilityRole={isHeading ? 'header' : undefined}
      color={color}
      maxFontSizeMultiplier={isHeading ? MOST_HEADING : MOST_TEXT}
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
