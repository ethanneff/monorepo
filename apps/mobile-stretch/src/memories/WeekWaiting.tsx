import { Touchable } from '@shared/components';
import { useCallback } from 'react';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getQuestion } from '@/recap/weeks';
import { getDay } from '@/rules/days';
import { GradientCard } from '@/ui/GradientCard';
import { Words } from '@/ui/Words';

const DETAIL = 'Your week is ready to look back on.';

/** Last week's recap, until it was opened. */
export const WeekWaiting = ({ week }: { readonly week: string }) => {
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
      <GradientCard>
        <Words
          isOnGradient
          size="title"
          title={question}
        />
        <Words
          isOnGradient
          title={DETAIL}
        />
      </GradientCard>
    </Touchable>
  );
};
