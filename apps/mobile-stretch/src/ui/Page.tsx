import { TabBarLayoutContext } from '@react-navigation/bottom-tabs';
import { HeaderShownContext } from '@react-navigation/elements';
import { useTheme, View } from '@shared/components';
import { type ReactNode, type Ref, use, useCallback, useState } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewRef,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FooterEdge } from './FooterEdge';
import { Heading } from './Heading';
import { RevealContext } from './reveal';
import { useScrollRoom } from './useScrollRoom';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly children?: ReactNode;
  /** The main action. It stays in reach of a thumb and above the keyboard. */
  readonly footer?: ReactNode;
  /** For a page that is one question. It sits lower, closer to the thumb. */
  readonly isQuestion?: boolean;
  /** A sentence under the title. */
  readonly lead?: string;
  /** `StepRings`, above the title. */
  readonly progress?: ReactNode;
  /** For a screen that opens further down. */
  readonly scrollRef?: Ref<KeyboardAwareScrollViewRef>;
  /** False when a list inside does the scrolling. */
  readonly scrolls?: boolean;
  readonly title?: string;
};

/** The most room above a question, as a share of the screen. */
const ABOVE_QUESTION = 0.15;
const SPACE_ON_KEYBOARD = 12;

export const Page = ({
  children,
  footer,
  isQuestion = false,
  lead,
  progress,
  scrollRef,
  scrolls = true,
  title,
}: Properties) => {
  const { colors, spacing, theme } = useTheme();
  const { height: screenHeight, isShort } = useTextSize();
  const insets = useSafeAreaInsets();
  const hasHeader = use(HeaderShownContext);
  const tabBar = use(TabBarLayoutContext);
  const [footerHeight, setFooterHeight] = useState(0);
  const { height, progress: keyboard } = useReanimatedKeyboardAnimation();
  const bottom = tabBar === undefined ? insets.bottom : 0;
  const footerBottom = Math.max(bottom, isShort ? spacing.$12 : spacing.$16);
  const covered = (tabBar?.height ?? 0) + footerBottom - SPACE_ON_KEYBOARD;
  const paddingBottom = footer ? spacing.$32 : bottom + spacing.$24;

  const { below, reveal, revealAgain, scrollProperties } = useScrollRoom({
    covered,
    paddingBottom,
    scrollRef,
  });

  const footerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: height.value + covered * keyboard.value }],
  }));

  const handleFooterLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      setFooterHeight(nativeEvent.layout.height);
      revealAgain();
    },
    [revealAgain],
  );

  const heading =
    title === undefined ? null : (
      <View gap={spacing.$8}>
        <Heading
          size="title"
          title={title}
        />
        {lead === undefined ? null : (
          <Words
            color="mutedForeground"
            title={lead}
          />
        )}
      </View>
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
            {progress}
            {heading}
            {children}
          </RevealContext>
        </KeyboardAwareScrollView>
      ) : (
        <View
          flex={1}
          style={{ ...inside, paddingBottom: 0 }}
        >
          {progress}
          {heading}
          {children}
        </View>
      )}
      {footer ? (
        <Animated.View
          onLayout={handleFooterLayout}
          style={footerStyle}
        >
          <View
            backgroundColor={colors.background}
            gap={spacing.$4}
            paddingBottom={footerBottom}
            paddingHorizontal={spacing.$24}
            paddingTop={spacing.$8}
          >
            {footer}
          </View>
          <FooterEdge below={below} />
        </Animated.View>
      ) : null}
    </View>
  );
};
