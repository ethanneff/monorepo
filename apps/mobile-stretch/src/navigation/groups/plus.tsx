import { ExtrasScreen } from '@/plus/Extras';
import { JourneysScreen } from '@/plus/Journeys';
import { LapseScreen } from '@/plus/Lapse';
import { OfferScreen } from '@/plus/Offer';

export const plusScreens = {
  Extras: { options: { title: 'Extra challenges' }, screen: ExtrasScreen },
  Journeys: { options: { title: 'Journeys' }, screen: JourneysScreen },
  Lapse: { options: { title: '' }, screen: LapseScreen },
  Offer: { options: { headerShown: false }, screen: OfferScreen },
};
