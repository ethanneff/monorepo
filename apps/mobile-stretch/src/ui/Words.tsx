import { Text, View } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { Fragment } from 'react';
import { type TextStyle } from 'react-native';
import { gradientForeground, headingDigits } from '@/theme';
import { textSizes } from './textSizes';
import { useTextSize } from './useTextSize';
import { splitWords, useWholeWords } from './useWholeWords';

type Properties = {
  readonly color?: ColorName;
  readonly isOnGradient?: boolean;
  readonly lines?: number;
  readonly size?: keyof typeof textSizes;
  readonly style?: TextStyle;
  readonly textAlign?: TextStyle['textAlign'];
  readonly title: string;
};

/** Wider than any word, so nothing in it wraps. */
const UNWRAPPED = 10_000;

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
  const { fit, isLarge } = useTextSize();
  const { fontSize, lineHeight, most, variant } = textSizes[size];
  const { check, share, textRef, wordsRef } = useWholeWords(title, fontSize);
  const isHeading = variant.startsWith('h');
  const type: TextStyle = {
    ...fit(fontSize * share, lineHeight * share, most),
    ...(isHeading && headingDigits),
    ...(isOnGradient && { color: gradientForeground }),
    ...style,
  };

  return (
    <Fragment>
      <Text
        color={color ?? (size === 'detail' ? 'mutedForeground' : 'foreground')}
        numberOfLines={lines}
        onLayout={check}
        ref={textRef}
        style={type}
        textAlign={textAlign}
        title={title}
        variant={variant}
      />
      {/* Its words, one under the other, are as wide as the longest of them. */}
      {isHeading || isLarge ? (
        <View
          accessibilityElementsHidden
          alignItems="flex-start"
          height={0}
          importantForAccessibility="no-hide-descendants"
          left={0}
          opacity={0}
          overflow="hidden"
          pointerEvents="none"
          position="absolute"
          top={0}
          width={UNWRAPPED}
        >
          <Text
            ref={wordsRef}
            style={type}
            title={splitWords(title).join('\n')}
            variant={variant}
          />
        </View>
      ) : null}
    </Fragment>
  );
};
