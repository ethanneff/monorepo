import { requireOptionalNativeModule } from 'expo';
import {
  type AgeRangeResponse,
  getRequiredRegulatoryFeaturesAsync,
  isEligibleForAgeFeaturesAsync,
  requestAgeRangeAsync,
  requestAgeSignalsAccessAsync,
} from 'expo-age-range';
import { Platform } from 'react-native';
import { type AgeAnswer } from './types';

const ADULT = 18;

/** Our own module, in `modules/age-check`. Only Android has it. */
const google = requireOptionalNativeModule<{
  isSharingMandatoryAsync: () => Promise<boolean>;
}>('AgeCheck');

/** Whether the law asks for it, by the person's region and account. Silent. */
const isRequiredByApple = async (): Promise<boolean> => {
  const features = await getRequiredRegulatoryFeaturesAsync();

  // Phones before iOS 26.4 can only say whether some age law applies.
  return features
    ? features.includes('declaredAgeRangeRequired')
    : (await isEligibleForAgeFeaturesAsync()) === true;
};

const isAge = (bound: null | number | undefined): bound is number =>
  typeof bound === 'number';

const read = ({ lowerBound, upperBound }: AgeRangeResponse): AgeAnswer => {
  if (isAge(lowerBound) && lowerBound >= ADULT) {
    return 'adult';
  }

  // Google leaves out both when nothing is shared. Apple leaves out the lower
  // one for someone younger than the age that was asked about.
  return Platform.OS === 'ios' || isAge(lowerBound) || isAge(upperBound)
    ? 'minor'
    : 'unknown';
};

const askApple = async (): Promise<AgeAnswer> =>
  (await isRequiredByApple())
    ? read(await requestAgeRangeAsync({ threshold1: ADULT }))
    : 'notNeeded';

const askGoogle = async (): Promise<AgeAnswer> => {
  if (!(await google?.isSharingMandatoryAsync())) {
    return 'notNeeded';
  }

  const status = await requestAgeSignalsAccessAsync();

  if (status === 'VERIFICATION_REQUIRED') {
    return 'unverified';
  }

  return status === 'SHARED'
    ? read(await requestAgeRangeAsync({ threshold1: ADULT }))
    : 'unknown';
};

/**
Asks Apple or Google for the age range of the person, only where the law makes
apps ask. Everywhere else it shows nothing. Rejects when the store can't say.
*/
export const askStore = async (): Promise<AgeAnswer> => {
  switch (Platform.OS) {
    case 'android': {
      return askGoogle();
    }
    case 'ios': {
      return askApple();
    }
    default: {
      return 'notNeeded';
    }
  }
};
