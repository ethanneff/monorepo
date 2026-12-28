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
import { Heading } from './Heading';
import { Words } from './Words';

type Properties = {
  readonly children?: ReactNode;
  /** The main action. It stays in reach of a thumb and above the keyboard. */
  readonly footer?: ReactNode;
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

const SPACE_ON_KEYBOARD = 12;

export const Page = ({
  children,
  footer,
  lead,
  progress,
  scrollRef,
  scrolls = true,
  title,
}: Properties) => {
  const { colors, spacing, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const hasHeader = use(HeaderShownContext);
  const tabBar = use(TabBarLayoutContext);
  const [footerHeight, setFooterHeight] = useState(0);
  const { height, progress: keyboard } = useReanimatedKeyboardAnimation();
  const bottom = tabBar === undefined ? insets.bottom : 0;
  const footerBottom = Math.max(bottom, spacing.$16);
  const covered = (tabBar?.height ?? 0) + footerBottom - SPACE_ON_KEYBOARD;

  const footerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: height.value + covered * keyboard.value }],
  }));

  const handleFooterLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      setFooterHeight(nativeEvent.layout.height);
    },
    [],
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
    paddingBottom: footer ? spacing.$32 : bottom + spacing.$24,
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
          ref={scrollRef}
          style={{ flex: 1 }}
        >
          {progress}
          {heading}
          {children}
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
            backgroundImage={`linear-gradient(to bottom, ${colors.background}00, ${colors.background})`}
            height={spacing.$24}
            left={0}
            pointerEvents="none"
            position="absolute"
            right={0}
            top={-spacing.$24}
          />
          <View
            backgroundColor={colors.background}
            gap={spacing.$4}
            paddingBottom={footerBottom}
            paddingHorizontal={spacing.$24}
            paddingTop={spacing.$8}
          >
            {footer}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
};
