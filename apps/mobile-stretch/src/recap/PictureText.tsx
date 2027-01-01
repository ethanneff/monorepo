import { Text } from '@shared/components';
import { gradientForeground, headingDigits } from '@/theme';
import { useTextSize } from '@/ui/useTextSize';

type Properties = {
  readonly isHeading?: boolean;
  readonly lineHeight?: number;
  readonly lines?: number;
  readonly size: number;
  readonly title: string;
};

/** Text in a picture. It keeps its size, because a picture is the same for all. */
export const PictureText = ({
  isHeading = false,
  lineHeight = 1.35,
  lines,
  size,
  title,
}: Properties) => {
  const { fontScale } = useTextSize();
  const fontSize = size / fontScale;

  return (
    <Text
      numberOfLines={lines}
      style={{
        ...(isHeading && headingDigits),
        color: gradientForeground,
        fontSize,
        lineHeight: fontSize * lineHeight,
      }}
      title={title}
      variant={isHeading ? 'h1' : 'small'}
    />
  );
};
