import { usePreventRemove } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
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
  const [destination, setDestination] = useState<Destination>();
  const isOnboarding = trigger === 'onboarding';

  const close = useCallback(() => {
    if (isOnboarding || !navigation.canGoBack()) {
      setDestination(tabs);
    } else {
      navigation.goBack();
    }
  }, [isOnboarding, navigation]);

  const openFeature = useCallback((feature: Feature) => {
    setDestination(destinations[feature]);
  }, []);

  usePreventRemove(isOnboarding && destination === undefined, close);

  useEffect(() => {
    if (!destination) {
      return;
    }

    if (isOnboarding) {
      useStretch.getState().actions.finishOnboarding();
      track('onboarding_step_finished', { step: 'offer' });
    }

    navigation.reset(destination);
  }, [destination, isOnboarding, navigation]);

  return { close, openFeature };
};
