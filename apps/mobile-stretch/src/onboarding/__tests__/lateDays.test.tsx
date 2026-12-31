import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { useStretch } from '@/store/store';
import { type OnboardingStep } from '@/store/types';
import { setTextSize } from '@/ui/testing';
import { openOnboarding } from '../testing/tools';

const steps: OnboardingStep[] = [
  'welcome',
  'interests',
  'comfort',
  'pace',
  'challenge',
  'reminder',
];

const state = () => useStretch.getState();
const isOnToday = () => screen.queryByText('Tabs {}') !== null;

const receiveDays = async () => {
  await act(async () => {
    useStretch.setState(({ onboarding }) => ({
      onboarding: { ...onboarding, finishedAt: 1 },
    }));
    await jest.advanceTimersByTimeAsync(500);
  });
};

describe('days that arrive during the first visit', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setTextSize(1);
    state().actions.removeAll();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each(steps)('leave %s for Today', async (step) => {
    await openOnboarding(step);

    expect(isOnToday()).toBe(false);

    await receiveDays();

    expect(isOnToday()).toBe(true);
  });

  it('leave the question about the first challenge for Today', async () => {
    const { id } = state().actions.startFirst('creative-001');

    state().actions.saveDraft(id, {});
    await openOnboarding('challenge');

    expect(screen.getByText('Did that minute feel longer?')).toBeTruthy();

    await receiveDays();

    expect(isOnToday()).toBe(true);
  });

  it('keep the starting point they came with', () => {
    state().actions.setStartingPace(4);
    state().actions.finishOnboarding();
    state().actions.setStartingPace(5);

    expect(state().paces).toMatchObject([{ pace: 4 }]);
  });
});
