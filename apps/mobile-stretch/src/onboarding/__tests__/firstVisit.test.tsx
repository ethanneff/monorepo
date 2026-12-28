import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, cleanup, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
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

describe('first visit', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setTextSize(1);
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
    await tap('checkbox', /^Mindful/u);
    await press('Continue');
    await tap('radio', /^Bold/u);
    await tap('checkbox', 'Spending money');
    await press('Continue');
    await tap('radio', /^2 of 5/u);
    await press('Continue');

    expect(screen.getByText('You picked mindful, so try this')).toBeTruthy();

    await press('Show me');
    await press('Done it');
    await tap('radio', /^4 of 5/u);
    await press('Save this minute');

    expect(
      screen.getByText(
        'Next come bold challenges, often mindful, and now and then a gentler one. We’ll leave out spending money.',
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
    await tap('radio', /^1 of 5/u);
    await press('Save this minute');
    await openOnboarding();

    expect(screen.getByText('Your first memory')).toBeTruthy();
    expect(selectDone(state())).toHaveLength(1);
  });

  it('keeps the answers and the step when going back', async () => {
    await openOnboarding('interests');
    await tap('checkbox', /^Social/u);
    await press('Continue');
    await tap('radio', /^Curious/u);
    await goBack();

    expect(getStep()).toBe('interests');
    expect(
      screen.getByRole('checkbox', { checked: true, name: /^Social/u }),
    ).toBeTruthy();

    await press('Continue');

    expect(
      screen.getByRole('radio', { checked: true, name: /^Curious/u }),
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

  it('keeps the question open and its answer after the app closed', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await openOnboarding();

    expect(screen.getByText('Did that minute feel longer?')).toBeTruthy();

    await tap('radio', /^4 of 5/u);
    await openOnboarding();

    expect(
      screen.getByRole('radio', { checked: true, name: /^4 of 5/u }),
    ).toBeTruthy();

    await press('Save this minute');

    expect(selectDone(state())).toMatchObject([{ longer: 4, source: 'first' }]);
  });

  it('forgets the answer of someone who went back, so they can swap', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await tap('radio', /^4 of 5/u);
    await goBack();
    await press('Swap it for another');

    expect(getStarted()).toStrictEqual(['mindful-001']);
  });

  it('takes a quick second tap on "Show me" for one tap', async () => {
    await openOnboarding('challenge');
    await fireEvent.press(screen.getByRole('button', { name: 'Show me' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Done it' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Swap it for another' }),
    );

    expect(screen.getByRole('button', { name: 'Done it' })).toBeTruthy();
    expect(getStarted()).toStrictEqual(['creative-001']);
  });

  it('reads out what an answer changed, and nothing on arrival', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    await openOnboarding('comfort');

    expect(announce).not.toHaveBeenCalled();

    await tap('radio', /^Bold/u);

    expect(announce).toHaveBeenLastCalledWith(
      expect.stringMatching(/^One you could get: /u),
    );

    await press('Continue');
    announce.mockClear();
    await tap('radio', /^2 of 5/u);

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(
      expect.stringMatching(/^Weeks that look alike/u),
    );
  });

  it('gives a challenge without an interest, and swaps it', async () => {
    await openOnboarding('interests');
    await press('Surprise me');
    await press('Continue');
    await tap('radio', /^3 of 5/u);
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
    await tap('radio', /^5 of 5/u);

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
});
