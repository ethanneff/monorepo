// The shared package has no wrapper for this one.
// eslint-disable-next-line no-restricted-imports
import { useWindowDimensions } from 'react-native';

const LARGE_TEXT = 1.5;

/** The person's text size, and type that grows with it only as far as it fits. */
export const useTextSize = () => {
  const { fontScale } = useWindowDimensions();

  return {
    /** A size that stops growing at `most` times itself. */
    fit: (fontSize: number, lineHeight: number, most: number) => {
      const share = Math.min(1, most / fontScale);

      return { fontSize: fontSize * share, lineHeight: lineHeight * share };
    },
    fontScale,
    /** Rows become columns from here on. */
    isLarge: fontScale >= LARGE_TEXT,
  };
};
