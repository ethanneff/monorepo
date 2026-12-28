import { Gradient, Touchable, useTheme } from '@shared/components';
import { useCallback } from 'react';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getQuestion } from '@/recap/weeks';
import { getDay } from '@/rules/days';
import { gradients } from '@/theme';
import { Words } from '@/ui/Words';

const DETAIL = 'Your week is ready to look back on.';
const RADIUS = 28;

/** Last week's recap, until it was opened. */
export const WeekWaiting = ({ week }: { readonly week: string }) => {
  const { spacing } = useTheme();
  const navigation = useAppNavigation();
  const question = getQuestion(week, getDay(now()));

  const handlePress = useCallback(() => {
    navigation.navigate('Recap', { week });
  }, [navigation, week]);

  return (
    <Touchable
      accessibilityLabel={`${question} ${DETAIL}`}
      accessibilityRole="button"
      activeOpacity={0.8}
      onPress={handlePress}
    >
      <Gradient
        borderCurve="continuous"
        borderRadius={RADIUS}
        gap={spacing.$8}
        padding={spacing.$24}
        stops={gradients.dusk}
      >
        <Words
          isOnGradient
          size="title"
          title={question}
        />
        <Words
          isOnGradient
          title={DETAIL}
        />
      </Gradient>
    </Touchable>
  );
};
