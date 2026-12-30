import { type Routes } from '@/navigation/routes';
import { type StretchState } from '@/store/types';

/**
Whether the offer may open: once a day, after only the first recap, and always
for a tapped feature. It doesn't know who has Oddquest+, so check `isPlus` too.
*/
export const canShowOffer = ({
  offers,
  today,
  trigger,
}: {
  offers: StretchState['offers'];
  today: string;
  trigger: Routes['Offer']['trigger'];
}): boolean =>
  trigger === 'feature' ||
  (offers.lastShownOn !== today && !(trigger === 'recap' && offers.recapShown));
