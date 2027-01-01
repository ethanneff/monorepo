import { usePreventRemove } from '@react-navigation/native';
import { useCallback, useRef } from 'react';
import { track } from '@/analytics';
import {
  type Feature,
  type Routes,
  useAppNavigation,
} from '@/navigation/routes';
import { useStretch } from '@/store/store';

type Destination = {
  index: number;
  routes: {
    [Name in keyof Routes]: { name: Name; params?: Routes[Name] };
  }[keyof Routes][];
};

const tabs: Destination = { index: 0, routes: [{ name: 'Tabs' }] };

const over = (name: 'Extras' | 'Insights' | 'Journeys' | 'Search') => ({
  index: 1,
  routes: [{ name: 'Tabs' as const }, { name }],
});

const destinations: Record<Feature, Destination> = {
  extras: over('Extras'),
  insights: over('Insights'),
  journeys: over('Journeys'),
  memories: {
    index: 0,
    routes: [{ name: 'Tabs', params: { screen: 'Memories' } }],
  },
  search: over('Search'),
  swaps: tabs,
};

/**
The ways out of the offer. The last step of onboarding is over whichever one
someone takes, so there even the phone's own back leads to the tabs.
*/
export const useLeaveOffer = (trigger: Routes['Offer']['trigger']) => {
  const navigation = useAppNavigation();
  const isLeavingRef = useRef(false);
  const isOnboarding = trigger === 'onboarding';

  const leaveFor = useCallback(
    (destination: Destination) => {
      if (isLeavingRef.current) {
        return;
      }

      isLeavingRef.current = true;

      if (isOnboarding) {
        useStretch.getState().actions.finishOnboarding();
        track('onboarding_step_finished', { step: 'offer' });
      }

      navigation.reset(destination);
    },
    [isOnboarding, navigation],
  );

  const close = useCallback(() => {
    if (isOnboarding || !navigation.canGoBack()) {
      leaveFor(tabs);
    } else {
      navigation.goBack();
    }
  }, [isOnboarding, leaveFor, navigation]);

  const openFeature = useCallback(
    (feature?: Feature) => {
      leaveFor(feature ? destinations[feature] : tabs);
    },
    [leaveFor],
  );

  usePreventRemove(isOnboarding, ({ data }) => {
    if (isLeavingRef.current) {
      navigation.dispatch(data.action);
    } else {
      leaveFor(tabs);
    }
  });

  return { close, openFeature };
};
