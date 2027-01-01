import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import {
  openLastStep,
  openOffer,
  press,
  setStore,
  startOver,
} from '../testing';

const track = jest.spyOn(services.analytics, 'track');

const TRY = 'Try 14 days free';

const isFinished = () =>
  useStretch.getState().onboarding.finishedAt !== undefined;

describe('leaving the offer', () => {
  beforeEach(startOver);

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each(['plus', 'trial', 'cancelled'] as const)(
    'never opens for someone who is %s',
    async (state) => {
      await setStore(state);

      const { getPath } = await openOffer({
        feature: 'journeys',
        trigger: 'feature',
      });

      expect(getPath()).toStrictEqual(['Tabs', 'Journeys']);
      expect(track).not.toHaveBeenCalledWith('offer_viewed', expect.anything());
    },
  );

  it('leads from the welcome straight to what was tapped', async () => {
    const { getPath } = await openOffer({
      feature: 'search',
      trigger: 'feature',
    });

    await press(TRY);
    await press('Search your memories');

    expect(getPath()).toStrictEqual(['Tabs', 'Search']);
  });

  it('opens the terms and the privacy policy', async () => {
    const { getRoute, goBack } = await openOffer();

    await press('Terms');

    expect(getRoute()).toMatchObject({ params: { page: 'terms' } });

    await goBack();
    await press('Privacy');

    expect(getRoute()).toMatchObject({ params: { page: 'privacy' } });
  });

  it('goes back where someone was, and counts it', async () => {
    const { getPath } = await openOffer();

    await press('Close');

    expect(getPath()).toStrictEqual(['Tabs']);
    expect(track).toHaveBeenCalledWith(
      'offer_closed',
      expect.objectContaining({ trigger: 'feature' }),
    );
  });

  it.each(['Close', 'Stay on the free plan'])(
    'ends onboarding with %s',
    async (name) => {
      const { getPath } = await openLastStep();

      await press(name);

      expect(isFinished()).toBe(true);
      expect(getPath()).toStrictEqual(['Tabs']);
      expect(track).toHaveBeenCalledWith(
        'onboarding_step_finished',
        expect.objectContaining({
          step: 'offer',
        }),
      );
    },
  );

  it('ends onboarding with the phone’s own back', async () => {
    const { getPath, goBack } = await openLastStep();

    await goBack();

    expect(isFinished()).toBe(true);
    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('ends onboarding after buying, over the tabs', async () => {
    const { getPath } = await openLastStep();

    await press(TRY);
    await press('Choose a journey');

    expect(isFinished()).toBe(true);
    expect(getPath()).toStrictEqual(['Tabs', 'Journeys']);
  });

  it('ends onboarding for someone who has Oddquest+ already', async () => {
    await setStore('plus');

    const { getPath } = await openLastStep();

    expect(isFinished()).toBe(true);
    expect(getPath()).toStrictEqual(['Tabs']);
  });
});
