import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { forgetHeld, startAnalytics } from '@/analytics';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { setTextSize } from '@/ui/testing';
import { openOnboarding, press, tap } from '../testing/tools';

const state = () => useStretch.getState();

const finishFirst = async () => {
  await openOnboarding('challenge');
  await press('Show me');
  await press('Done it');
  await tap('radio', /^4 of 5/u);
  await press('Save this minute');
};

describe('whether usage may be counted', () => {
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

  it('counts each step and the first challenge after a yes', async () => {
    const track = jest.spyOn(services.analytics, 'track');
    const stop = startAnalytics();

    await openOnboarding();
    await press('Get started');
    await press('Surprise me');
    await press('Continue');
    await tap('radio', /^2 of 5/u);
    await press('Continue');
    await press('Show me');
    await press('Done it');
    await tap('radio', /^4 of 5/u);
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

  it('comes after what the answers changed, also on a tall phone', async () => {
    const tall = { fontScale: 1, height: 874, scale: 3, width: 402 };

    Dimensions.set({ screen: tall, window: tall });
    await finishFirst();

    // What scrolls, without the footer, where it would cover them.
    const parts = screen.container
      .queryAll(({ type }) => type === 'RCTScrollView')
      .flatMap((page) =>
        within(page).queryAllByText(/^(?:Help make|Next come)/u),
      );

    expect(parts).toHaveLength(2);
    expect(parts[0]).toHaveTextContent(/^Next come/u);
  });

  it('leaves room for the answers on a short screen', async () => {
    const short = { fontScale: 1, height: 667, scale: 2, width: 375 };

    Dimensions.set({ screen: short, window: short });
    await finishFirst();

    expect(screen.getByText(/^Pick the plainest thing/u)).toHaveStyle({
      lineHeight: 22,
    });
    expect(screen.queryByText(/^You just made an ordinary/u)).toBeNull();
    expect(screen.getByText(/^Next come/u)).toHaveStyle({ lineHeight: 20 });
  });

  it('keeps its room after an answer, so the memory stays as it is', async () => {
    await finishFirst();

    // It reaches the part around the button that is told its size.
    await fireEvent(
      screen.getByRole('button', { name: 'No thanks' }),
      'layout',
      {
        nativeEvent: { layout: { height: 140, width: 300, x: 0, y: 0 } },
      },
    );
    await press('No thanks');

    expect(screen.getByLabelText(/^Then we won’t/u)).toHaveStyle({
      minHeight: 140,
    });
  });

  it('counts nothing after a no, and says where to change it', async () => {
    const track = jest.spyOn(services.analytics, 'track');
    const stop = startAnalytics();

    await finishFirst();
    await press('No thanks');

    expect(state().settings.statistics).toBe(false);
    expect(
      screen.getByText(
        'Then we won’t. If Oddquest breaks, it still sends a report, without your name. You can change this in You.',
      ),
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

    expect(state().onboarding.step).toBe('reminder');
    expect(state().settings.statistics).toBeUndefined();
    expect(track).not.toHaveBeenCalled();
  });

  it('never asks someone who answered before', async () => {
    state().actions.setStatistics(false);
    await finishFirst();

    expect(screen.getByText('Your first memory')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'No thanks' })).toBeNull();
  });
});
