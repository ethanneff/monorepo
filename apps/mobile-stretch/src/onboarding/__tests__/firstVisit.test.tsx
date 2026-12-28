import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, cleanup, screen } from '@testing-library/react-native';
import { forgetHeld, startAnalytics } from '@/analytics';
import { services } from '@/services';
import { selectDone } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type OnboardingStep } from '@/store/types';
import { setTextSize } from '@/ui/testing';
import { goBack, openOnboarding, press, tap } from '../testing/tools';

const state = () => useStretch.getState();
const getStep = () => state().onboarding.step;
const getStarted = () =>
  Object.values(state().entries).map(({ challengeId }) => challengeId);

const finishFirst = async () => {
  await openOnboarding('challenge');
  await press('Show me');
  await press('Done it');
  await tap('radio', /^4 of 5/u);
  await press('Save this minute');
};

describe('first visit', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setTextSize(1);
    forgetHeld();
    state().actions.removeAll();
    useStretch.setState({ settings: {} });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('goes from Welcome to the offer, with a real first memory', async () => {
    await openOnboarding();
    await press('Get started');
    await tap('checkbox', /^Mindful/v);
    await press('Continue');
    await tap('radio', /^Bold/v);
    await tap('checkbox', 'Spending money');
    await press('Continue');
    await tap('radio', /^2 of 5/v);
    await press('Continue');

    expect(screen.getByText('You picked mindful, so try this')).toBeTruthy();

    await press('Show me');
    await press('Done it');
    await tap('radio', /^4 of 5/v);
    await press('Save this minute');

    expect(
      screen.getByText(
        'Next come bold challenges, often mindful. We’ll leave out spending money.',
      ),
    ).toBeTruthy();

    await press('Continue');
    await press('Remind me at 9:00 AM');

    expect(state()).toMatchObject({
      choices: {
        comfort: 3,
        exclusions: ['spending'],
        interests: ['mindful'],
      },
      onboarding: { step: 'offer' },
      paces: [{ pace: 2 }],
      reminder: { hour: 9, minute: 0 },
    });
    expect(selectDone(state())).toMatchObject([
      { challengeId: 'mindful-001', longer: 4, source: 'first' },
    ]);
    expect(screen.getByText('Offer {"trigger":"onboarding"}')).toBeTruthy();
  });

  it('counts each step and the first challenge after a yes', async () => {
    const track = jest.spyOn(services.analytics, 'track');
    const stop = startAnalytics();

    await openOnboarding();
    await press('Get started');
    await press('Surprise me');
    await press('Continue');
    await tap('radio', /^2 of 5/v);
    await press('Continue');
    await press('Show me');
    await press('Done it');
    await tap('radio', /^4 of 5/v);
    await press('Save this minute');

    expect(track).not.toHaveBeenCalled();

    await press('Yes, count mine');
    await press('Continue');
    await press('Not now');
    stop();

    const challenge = { category: 'creative', challenge_id: 'creative-001' };

    expect(track.mock.calls).toMatchObject([
      ['onboarding_step_finished', { step: 'welcome' }],
      ['onboarding_step_finished', { step: 'interests' }],
      ['onboarding_step_finished', { step: 'comfort' }],
      ['onboarding_step_finished', { step: 'pace' }],
      ['challenge_finished', { ...challenge, source: 'first' }],
      ['reflection_answered', challenge],
      ['onboarding_step_finished', { step: 'challenge' }],
      ['onboarding_step_finished', { step: 'reminder' }],
    ]);
  });

  it('counts nothing after a no, and says where to change it', async () => {
    const track = jest.spyOn(services.analytics, 'track');
    const stop = startAnalytics();

    await finishFirst();
    await press('No thanks');

    expect(state().settings.statistics).toBe(false);
    expect(
      screen.getByText('Then we won’t. You can change this in You.'),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'No thanks' })).toBeNull();

    await press('Continue');
    stop();

    expect(track).not.toHaveBeenCalled();
  });

  it('stays off for someone who moves on without an answer', async () => {
    const track = jest.spyOn(services.analytics, 'track');
    const stop = startAnalytics();

    await finishFirst();
    await press('Continue');
    stop();

    expect(getStep()).toBe('reminder');
    expect(state().settings.statistics).toBeUndefined();
    expect(track).not.toHaveBeenCalled();
  });

  it('never asks someone who answered before', async () => {
    state().actions.setStatistics(false);
    await finishFirst();

    expect(screen.getByText('Your first memory')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'No thanks' })).toBeNull();
  });

  it.each<[OnboardingStep, string]>([
    [
      'welcome',
      'One small new thing a day, so your weeks stop blurring together',
    ],
    ['interests', 'What are you in the mood for?'],
    ['comfort', 'How far should we stretch?'],
    ['pace', 'How fast did last week go by?'],
    ['challenge', 'Here’s one to try right now'],
    ['reminder', 'When should we nudge you?'],
  ])('opens again at %s', async (step, title) => {
    await openOnboarding(step);

    expect(screen.getByText(title)).toBeTruthy();
    expect(getStep()).toBe(step);
  });

  it('opens with the challenge still revealed', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await openOnboarding();

    expect(screen.getByRole('button', { name: 'Done it' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Show me' })).toBeNull();
  });

  it('opens with the first memory once the challenge is done', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await tap('radio', /^1 of 5/v);
    await press('Save this minute');
    await openOnboarding();

    expect(screen.getByText('Your first memory')).toBeTruthy();
    expect(selectDone(state())).toHaveLength(1);
  });

  it('keeps the answers and the step when going back', async () => {
    await openOnboarding('interests');
    await tap('checkbox', /^Social/v);
    await press('Continue');
    await tap('radio', /^Curious/v);
    await goBack();

    expect(getStep()).toBe('interests');
    expect(
      screen.getByRole('checkbox', { checked: true, name: /^Social/v }),
    ).toBeTruthy();

    await press('Continue');

    expect(
      screen.getByRole('radio', { checked: true, name: /^Curious/v }),
    ).toBeTruthy();
  });

  it('goes back from the question to the challenge', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await goBack();

    expect(screen.getByRole('button', { name: 'Done it' })).toBeTruthy();
    expect(getStep()).toBe('challenge');
  });

  it('gives a challenge without an interest, and swaps it', async () => {
    await openOnboarding('interests');
    await press('Surprise me');
    await press('Continue');
    await tap('radio', /^3 of 5/v);
    await press('Continue');
    await press('Show me');

    expect(getStarted()).toStrictEqual(['creative-001']);

    await press('Swap it for another');

    expect(getStarted()).toStrictEqual(['mindful-001']);
  });

  it('follows changed interests while the challenge is waiting', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await cleanup();
    state().actions.setChoices({ ...state().choices, interests: ['social'] });
    await openOnboarding('interests');
    await press('Continue');

    expect(getStarted()).toStrictEqual(['social-001']);
  });

  it('needs an answer before it moves on', async () => {
    await openOnboarding('pace');
    await press('Continue');

    expect(getStep()).toBe('pace');
  });

  it('saves one memory for two quick taps', async () => {
    const track = jest.spyOn(services.analytics, 'track');

    state().actions.setStatistics(true);
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await tap('radio', /^5 of 5/v);

    const { props } = screen.getByRole('button', { name: 'Save this minute' });
    const { onClick } = props as { onClick: (event: object) => void };

    await act(() => {
      onClick({});
      onClick({});
    });

    expect(selectDone(state())).toHaveLength(1);
    expect(
      track.mock.calls.filter(([event]) => event === 'challenge_finished'),
    ).toHaveLength(1);
  });

  it('opens sign-in for someone with an account', async () => {
    await openOnboarding();
    await press('I already have an account');

    expect(screen.getByText('SignIn {}')).toBeTruthy();
  });
});
