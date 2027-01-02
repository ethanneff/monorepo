import { ScrollView, useTheme, View } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { type ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, SIDE } from '@/theme';
import { useIsLarge } from './useIsLarge';

type Properties = {
  /** The main action of a long page. It stays in view while the page scrolls. */
  readonly bar?: ReactNode;
  readonly children: ReactNode;
  /** Stays at the end of the page. */
  readonly footer?: ReactNode;
  /** What stands on the colored part above the white sheet. */
  readonly header: ReactNode;
  /** What the phone shows around it: nothing, a bar with a back button, or tabs. */
  readonly kind?: 'full' | 'pushed' | 'tab';
  readonly tint?: ColorName;
};

/** A colored top with a white sheet under it. All of it scrolls. */
export const Page = ({
  bar,
  children,
  footer,
  header,
  kind = 'pushed',
  tint = 'background',
}: Properties) => {
  const { colors } = useTheme();
  const { bottom, top } = useSafeAreaInsets();
  // Large words need the whole screen, so there it scrolls along.
  const isLarge = useIsLarge();
  const isFixed = bar !== undefined && !isLarge;

  return (
    <View
      backgroundColor={colors[tint]}
      flex={1}
    >
      {/* Pulling past the end shows the sheet, not the color behind it. */}
      <View
        backgroundColor={colors.card}
        bottom={0}
        height="40%"
        left={0}
        position="absolute"
        right={0}
      />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          backgroundColor={colors[tint]}
          flexGrow={1}
        >
          <View
            gap={8}
            paddingBottom={18}
            paddingHorizontal={SIDE}
            paddingTop={kind === 'pushed' ? 4 : top + 12}
          >
            {header}
          </View>
          <View
            backgroundColor={colors.card}
            borderTopLeftRadius={radius.round}
            borderTopRightRadius={radius.round}
            flexGrow={1}
            gap={14}
            paddingBottom={(kind === 'tab' || isFixed ? 0 : bottom) + 20}
            paddingHorizontal={SIDE}
            paddingTop={22}
          >
            {children}
            {isLarge ? bar : null}
            {footer === undefined ? null : (
              <View
                gap={8}
                marginTop="auto"
                paddingTop={8}
              >
                {footer}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
      {/* What scrolls up never runs through the clock. */}
      {kind === 'pushed' ? null : (
        <View
          backgroundColor={colors[tint]}
          height={top}
          left={0}
          position="absolute"
          right={0}
          top={0}
        />
      )}
      {isFixed ? (
        <View
          backgroundColor={colors.card}
          borderColor={colors.border}
          borderTopWidth={1}
          gap={4}
          paddingBottom={kind === 'tab' ? 12 : bottom + 8}
          paddingHorizontal={SIDE}
          paddingTop={12}
        >
          {bar}
        </View>
      ) : null}
    </View>
  );
};
