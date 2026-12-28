import { HeaderShownContext } from '@react-navigation/elements';
import { useTheme, View } from '@shared/components';
import { type ReactNode, type Ref, use, useCallback, useState } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewRef,
} from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PageFooter } from './PageFooter';
import { PageTitle } from './PageTitle';
import { RevealContext } from './reveal';
import { useFooterRoom } from './useFooterRoom';
import { useScrollRoom } from './useScrollRoom';
import { useTextSize } from './useTextSize';

type Properties = {
  readonly children?: ReactNode;
  /** The main action. It stays in reach of a thumb and above the keyboard. */
  readonly footer?: ReactNode;
  /** For a page that is one question. It sits lower, closer to the thumb. */
  readonly isQuestion?: boolean;
  /** A sentence under the title. */
  readonly lead?: string;
  /** For a screen that opens further down. */
  readonly scrollRef?: Ref<KeyboardAwareScrollViewRef>;
  /** False when a list inside does the scrolling. */
  readonly scrolls?: boolean;
  /**
  A quiet action after the main one. At large text on a short screen it comes
  after the page instead, so there is room to read.
  */
  readonly second?: ReactNode;
  readonly title?: string;
};

/** The most room above a question, as a share of the screen. */
const ABOVE_QUESTION = 0.15;

export const Page = ({
  children,
  footer,
  isQuestion = false,
  lead,
  scrollRef,
  scrolls = true,
  second,
  title,
}: Properties) => {
  const { colors, spacing, theme } = useTheme();
  const { height: screenHeight, isLarge, isShort } = useTextSize();
  const isSecondInside = isLarge && isShort;
  const insets = useSafeAreaInsets();
  const hasHeader = use(HeaderShownContext);
  const [footerHeight, setFooterHeight] = useState(0);
  const { bottom, covered, footerBottom } = useFooterRoom();
  const paddingBottom = footer ? spacing.$32 : bottom + spacing.$24;

  const { below, reveal, revealAgain, scrollProperties } = useScrollRoom({
    covered,
    paddingBottom,
    scrollRef,
  });

  const handleFooterLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      setFooterHeight(nativeEvent.layout.height);
      revealAgain();
    },
    [revealAgain],
  );

  const heading =
    title === undefined ? null : (
      <PageTitle
        lead={lead}
        title={title}
      />
    );

  const inside = {
    flexGrow: 1,
    gap: spacing.$24,
    paddingBottom,
    paddingHorizontal: spacing.$24,
    paddingTop: hasHeader ? spacing.$8 : spacing.$24,
  };

  return (
    <View
      backgroundColor={colors.background}
      flex={1}
      paddingTop={hasHeader ? 0 : insets.top}
    >
      {scrolls ? (
        <KeyboardAwareScrollView
          bottomOffset={footerHeight + spacing.$32}
          contentContainerStyle={inside}
          indicatorStyle={theme === 'dark' ? 'white' : 'black'}
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1 }}
          // eslint-disable-next-line react/jsx-props-no-spreading
          {...scrollProperties}
        >
          <RevealContext value={reveal}>
            {isQuestion ? (
              <View
                flexGrow={1}
                maxHeight={screenHeight * ABOVE_QUESTION}
              />
            ) : null}
            {heading}
            {children}
            {isSecondInside ? second : null}
          </RevealContext>
        </KeyboardAwareScrollView>
      ) : (
        <View
          flex={1}
          style={{ ...inside, paddingBottom: 0 }}
        >
          {heading}
          {children}
        </View>
      )}
      {footer ? (
        <PageFooter
          below={below}
          covered={covered}
          main={footer}
          onLayout={handleFooterLayout}
          paddingBottom={footerBottom}
          second={isSecondInside ? undefined : second}
        />
      ) : null}
    </View>
  );
};
