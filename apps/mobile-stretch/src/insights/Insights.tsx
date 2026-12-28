import { useCallback, useMemo } from 'react';
import { useAccess } from '@/access';
import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { selectDone } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { EmptyState } from '@/ui/EmptyState';
import { Page } from '@/ui/Page';
import { AllInsights } from './AllInsights';
import { getInsights } from './getInsights';
import { InsightsPreview } from './InsightsPreview';

export const InsightsScreen = () => {
  const navigation = useAppNavigation();
  const { isPlus } = useAccess();
  const entries = useStretch(selectDone);
  const today = getDay(now());
  const insights = useMemo(
    () =>
      getInsights({
        entries,
        getCategory: (id) => getChallenge(id)?.category,
        today,
      }),
    [entries, today],
  );

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  if (insights.answers === 0) {
    return (
      <Page>
        <EmptyState
          action={{ onPress: handleBack, title: 'Go back' }}
          detail="After a challenge, say if the day felt longer. This page shows what your answers add up to."
          icon="chart-timeline-variant"
          title="Your insights start with one answer"
        />
      </Page>
    );
  }

  return isPlus ? (
    <AllInsights
      insights={insights}
      today={today}
    />
  ) : (
    <InsightsPreview
      insights={insights}
      today={today}
    />
  );
};
