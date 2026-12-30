import { HeaderShownContext } from '@react-navigation/elements';
import { useTheme, View } from '@shared/components';
import { type ReactNode, use, useCallback } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PageEnd } from './PageEnd';
import { PageFooter } from './PageFooter';
import { PageTitle } from './PageTitle';
import { RevealContext } from './reveal';
import { useFirstMoment } from './useFirstMoment';
import { useFooterPlace } from './useFooterPlace';
import { FOOTER_TOP, useFooterRoom } from './useFooterRoom';
import { useScrollRoom } from './useScrollRoom';
import { useTextSize } from './useTextSize';

type Properties = {
  readonly children?: ReactNode;
  /** The main action. It stays in reach of a thumb and above the keyboard. */
  readonly footer?: ReactNode;
  /** For a page that replaced another on the same screen. Focus goes to its title. */
  readonly isNew?: boolean;
  /** For a page that is one question. It sits lower, closer to the thumb. */
  readonly isQuestion?: boolean;
  /** A sentence under the title. */
  readonly lead?: string;
  /** False when a list inside does the scrolling. */
  readonly scrolls?: boolean;
  /**
  A quiet action after the main one. At large text on a short screen it comes
  after the page instead, so there is room to read.
  */
  readonly second?: ReactNode;
  /**
  The title with news that a look at the page gives at once. A screen reader starts
  at the title, and cuts off anything it is told before it gets there.
  */
  readonly spokenTitle?: string;
  readonly title?: string;
};

/** The most room above a question, as a share of the screen. */
const ABOVE_QUESTION = 0.15;

export const Page = ({
  children,
  footer,
  isNew,
  isQuestion = false,
  lead,
  scrolls = true,
  second,
  spokenTitle,
  title,
}: Properties) => {
  const { colors, spacing, theme } = useTheme();
  const { height: screenHeight } = useTextSize();
  const insets = useSafeAreaInsets();
  const hasHeader = use(HeaderShownContext);
  const isFirstMoment = useFirstMoment(isNew);
  const { bottom, covered, footerBottom } = useFooterRoom();
  const place = useFooterPlace(footer, footerBottom + FOOTER_TOP);
  const { handlePinned, isPinned, isSecondInside } = place;
  const paddingBottom = isPinned ? spacing.$32 : bottom + spacing.$24;

  const { below, followAgain, reveal, scrollProperties } = useScrollRoom({
    covered,
    paddingBottom,
  });

  const handleFooterLayout = useCallback(
    (event: LayoutChangeEvent) => {
      handlePinned(event);
      followAgain();
    },
    [followAgain, handlePinned],
  );

  const heading = (
    <PageTitle
      isNew={isNew}
      lead={lead}
      spoken={spokenTitle}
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
      onStartShouldSetResponderCapture={isFirstMoment}
      paddingTop={hasHeader ? 0 : insets.top}
    >
      {scrolls ? (
        <KeyboardAwareScrollView
          bottomOffset={place.room + spacing.$32}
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
            <PageEnd
              main={isPinned ? undefined : footer}
              onLayout={place.handleInside}
              second={isSecondInside ? second : undefined}
            />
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
      {isPinned ? (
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
