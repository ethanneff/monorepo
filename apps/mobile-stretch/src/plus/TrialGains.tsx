import { useEffect } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { Page } from '@/ui/Page';
import { TrialSummary } from './TrialSummary';
import { useTrial } from './useTrial';

/** What the free trial gave, before someone decides. */
export const TrialGainsScreen = () => {
  const navigation = useAppNavigation();
  const trial = useTrial();
  const isOver = trial === undefined;

  useEffect(() => {
    if (isOver) {
      navigation.goBack();
    }
  }, [isOver, navigation]);

  return trial ? <TrialSummary trial={trial} /> : <Page />;
};
