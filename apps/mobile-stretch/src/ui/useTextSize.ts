// The shared package has no wrapper for this one.
// eslint-disable-next-line no-restricted-imports
import { useWindowDimensions } from 'react-native';

const LARGE_TEXT = 1.5;
/** An iPhone SE is 667 high and a small Android phone 640. The rest are above 740. */
const SHORT = 700;

/** The person's text size and screen, and type that grows only as far as it fits. */
export const useTextSize = () => {
  const { fontScale, height, width } = useWindowDimensions();

  return {
    /** A size that stops growing at `most` times itself. */
    fit: (fontSize: number, lineHeight: number, most: number) => {
      const share = Math.min(1, most / fontScale);

      return { fontSize: fontSize * share, lineHeight: lineHeight * share };
    },
    fontScale,
    /** Of the whole screen. */
    height,
    /** Rows become columns from here on. */
    isLarge: fontScale >= LARGE_TEXT,
    /** A footer has to leave room for the page here. */
    isShort: height < SHORT,
    /** Of the whole screen. */
    width,
  };
};
