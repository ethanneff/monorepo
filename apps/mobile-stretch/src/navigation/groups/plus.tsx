import { CloseButton } from '@/plus/CloseButton';
import { ExtrasScreen } from '@/plus/Extras';
import { JourneysScreen } from '@/plus/Journeys';
import { LapseScreen } from '@/plus/Lapse';
import { OfferScreen } from '@/plus/Offer';
import { TrialGainsScreen } from '@/plus/TrialGains';

const renderClose = () => <CloseButton />;

export const plusScreens = {
  Extras: { options: { title: 'Extra challenges' }, screen: ExtrasScreen },
  Journeys: { options: { title: 'Journeys' }, screen: JourneysScreen },
  Lapse: {
    options: { headerLeft: renderClose, title: '' },
    screen: LapseScreen,
  },
  Offer: {
    options: { headerLeft: renderClose, title: '' },
    screen: OfferScreen,
  },
  TrialGains: {
    options: { title: 'Your free trial' },
    screen: TrialGainsScreen,
  },
};
