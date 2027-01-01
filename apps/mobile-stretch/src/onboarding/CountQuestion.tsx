import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useMemo, useState } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { useNewPart } from '@/ui/useNewPart';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';

const answer = (statistics: boolean) => () => {
  useStretch.getState().actions.setStatistics(statistics);
};

const handleYes = answer(true);
const handleNo = answer(false);

/** Asks once whether usage may be counted. Moving on without an answer is a no. */
export const CountQuestion = () => {
  const { borderRadius, colors } = useTheme();
  const { isLarge } = useTextSize();
  const statistics = useStretch(({ settings }) => settings.statistics);
  const wasAnswered = useMemo(
    () => useStretch.getState().settings.statistics !== undefined,
    [],
  );

  // The thanks takes the same room, so the memory above it stays as it is.
  const [height, setHeight] = useState(0);

  const handleLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    setHeight(nativeEvent.layout.height);
  }, []);

  const ref = useNewPart(!wasAnswered && statistics !== undefined);

  if (wasAnswered) {
    return null;
  }

  if (statistics !== undefined) {
    const thanks = statistics
      ? 'Thank you. You can change this in You.'
      : 'Then we won’t. If Oddquest breaks, it still sends a report, without your name. You can change this in You.';

    return (
      <View
        accessibilityLabel={thanks}
        accessible
        justifyContent="center"
        minHeight={height}
        ref={ref}
      >
        <Words
          size="detail"
          textAlign="center"
          title={thanks}
        />
      </View>
    );
  }

  return (
    <View
      backgroundColor={colors.muted}
      borderRadius={borderRadius.$16}
      gap={spacing.$12}
      onLayout={handleLayout}
      padding={spacing.$16}
    >
      <Words title="Help make Oddquest better? We count taps, never words." />
      <View
        flexDirection={isLarge ? 'column' : 'row'}
        gap={spacing.$8}
      >
        <View flex={isLarge ? undefined : 1}>
          <ActionButton
            kind="choice"
            onPress={handleYes}
            title="Yes, count mine"
          />
        </View>
        <View flex={isLarge ? undefined : 1}>
          <ActionButton
            kind="choice"
            onPress={handleNo}
            title="No thanks"
          />
        </View>
      </View>
    </View>
  );
};
