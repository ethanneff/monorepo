import { afterEach, describe, expect, it, jest } from '@jest/globals';
import {
  getRequiredRegulatoryFeaturesAsync,
  isEligibleForAgeFeaturesAsync,
  requestAgeRangeAsync,
  requestAgeSignalsAccessAsync,
} from 'expo-age-range';
import { Platform } from 'react-native';
import { askStore } from '../askStore';

const mockIsMandatory = jest.fn<() => Promise<boolean>>();

jest.mock('expo', () => ({
  requireOptionalNativeModule: () => ({
    isSharingMandatoryAsync: () => mockIsMandatory(),
  }),
}));

const features = jest.mocked(getRequiredRegulatoryFeaturesAsync);
const eligible = jest.mocked(isEligibleForAgeFeaturesAsync);
const range = jest.mocked(requestAgeRangeAsync);
const access = jest.mocked(requestAgeSignalsAccessAsync);

const setSystem = (os: typeof Platform.OS): void => {
  jest.replaceProperty(Platform, 'OS', os);
};

describe('asking the store for an age', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    range.mockClear();
    access.mockClear();
  });

  describe('on an iPhone', () => {
    it.each([
      ['no law applies', [], null],
      [
        'only updates need a parent',
        ['significantAppChangeRequiresParentalConsent'],
        null,
      ],
      ['an older iOS says no law applies', null, false],
      ['the iOS is too old to say', null, null],
    ] as const)(
      'shows nothing when %s',
      async (_name, required, isEligible) => {
        setSystem('ios');
        features.mockResolvedValue(required as never);
        eligible.mockResolvedValue(isEligible);

        await expect(askStore()).resolves.toBe('notNeeded');
        expect(range).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['adult', { lowerBound: 18, upperBound: null }],
      ['minor', { lowerBound: null, upperBound: 17 }],
      ['minor', { lowerBound: null, upperBound: null }],
      ['minor', { lowerBound: 13, upperBound: 17 }],
    ] as const)('says %s for %j', async (answer, response) => {
      setSystem('ios');
      features.mockResolvedValue(['declaredAgeRangeRequired']);
      range.mockResolvedValue(response);

      await expect(askStore()).resolves.toBe(answer);
      expect(range).toHaveBeenCalledWith({ threshold1: 18 });
    });

    it('asks on an older iOS where a law applies', async () => {
      setSystem('ios');
      features.mockResolvedValue(null);
      eligible.mockResolvedValue(true);
      range.mockResolvedValue({ lowerBound: 18, upperBound: null });

      await expect(askStore()).resolves.toBe('adult');
    });
  });

  describe('on Android', () => {
    it('shows nothing where no law makes Google share it', async () => {
      setSystem('android');
      mockIsMandatory.mockResolvedValue(false);

      await expect(askStore()).resolves.toBe('notNeeded');
      expect(access).not.toHaveBeenCalled();
    });

    it.each([
      ['adult', { lowerBound: 18, upperBound: null }],
      ['minor', { lowerBound: 16, upperBound: 17 }],
      ['minor', { lowerBound: null, upperBound: 12 }],
      ['unknown', { lowerBound: null, upperBound: null }],
    ] as const)('says %s for %j', async (answer, response) => {
      setSystem('android');
      mockIsMandatory.mockResolvedValue(true);
      access.mockResolvedValue('SHARED');
      range.mockResolvedValue(response);

      await expect(askStore()).resolves.toBe(answer);
    });

    it.each([
      ['unverified', 'VERIFICATION_REQUIRED'],
      ['unknown', 'NOT_SHARED'],
      ['unknown', null],
    ] as const)('says %s when Google says %s', async (answer, status) => {
      setSystem('android');
      mockIsMandatory.mockResolvedValue(true);
      access.mockResolvedValue(status);

      await expect(askStore()).resolves.toBe(answer);
      expect(range).not.toHaveBeenCalled();
    });
  });
});
