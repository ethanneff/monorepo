import { type Package } from '@shared/services';
import { useEffect, useRef } from 'react';
import { getAccess } from '@/access';
import { track } from '@/analytics';
import { type Routes } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { getPlan } from './getPlan';

type Input = Routes['Offer'] & {
  /** The plan that is picked, once there are prices. */
  item?: Package;
};

/** Remembers and counts that the offer was shown, and that it was closed. */
export const useOfferCount = ({ feature, item, trigger }: Input): void => {
  const planRef = useRef<'month' | 'none' | 'year'>('none');

  useEffect(() => {
    planRef.current = item ? getPlan(item) : 'none';
  }, [item]);

  useEffect(() => {
    useStretch.getState().actions.showOffer(trigger);
    track('offer_viewed', { feature, trigger });

    return () => {
      if (!getAccess().isPlus) {
        track('offer_closed', { feature, plan: planRef.current, trigger });
      }
    };
  }, [feature, trigger]);
};
