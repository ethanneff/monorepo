import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { hide } from 'expo-splash-screen';
import { AppState, Linking } from 'react-native';
import { getAccess } from '../access';
import { App } from '../App';
import { services } from '../services';
import { report } from '../store/reporter';
import { useStretch } from '../store/store';
import { standIn } from '../testing/purchases';

const front = jest.spyOn(AppState, 'addEventListener');
const links = jest.spyOn(Linking, 'addEventListener');
const firstLink = jest.spyOn(Linking, 'getInitialURL');
const capture = jest.spyOn(services.errors, 'capture');

const actions = () => useStretch.getState().actions;

// Lets promises finish, and the short animations of a press.
const settle = async () => {
  await jest.advanceTimersByTimeAsync(500);
};

const openLink = async (url: string) => {
  const [, listener] = links.mock.calls.at(-1) ?? [];

  await act(async () => {
    listener?.({ url });
    await settle();
  });
};

const openApp = async () => {
  await render(<App />);
  await act(settle);
};

const comeToFront = async () => {
  await act(async () => {
    for (const [, listener] of front.mock.calls) {
      listener('active');
    }

    await settle();
  });
};

describe('app', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    firstLink.mockResolvedValue(null);
    actions().removeAll();
    standIn.set('free');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('opens on the welcome screen the first time', async () => {
    await openApp();

    expect(screen.getByText('Get started')).toBeTruthy();
    expect(hide).toHaveBeenCalledTimes(1);
  });

  it('comes back to the step someone left', async () => {
    actions().goToStep('pace');
    await openApp();

    expect(screen.getByText('How fast did last week go by?')).toBeTruthy();
  });

  it('opens the tabs after onboarding', async () => {
    actions().finishOnboarding();
    await openApp();

    expect(screen.getAllByText('Today').length).toBeGreaterThan(0);
    expect(screen.queryByText('Get started')).toBeNull();
  });

  it('shows the first screen while the store never answers', async () => {
    const ask = jest.spyOn(services.purchases, 'getSubscription');

    ask.mockReturnValueOnce(
      new Promise(() => {
        // No answer ever comes.
      }),
    );
    actions().finishOnboarding();
    await openApp();

    expect(screen.getAllByText('Today').length).toBeGreaterThan(0);
    expect(hide).toHaveBeenCalledTimes(1);
  });

  it('sends the errors of the phone to the error reports', async () => {
    await openApp();

    const error = new Error('Oddquest could not save its data');

    report(error);

    expect(capture).toHaveBeenCalledWith(error);
  });

  it('asks about access at the start, on a change, and at the front', async () => {
    standIn.set('plus');
    await openApp();

    expect(getAccess().isPlus).toBe(true);

    await act(async () => {
      standIn.set('free');
      await settle();
    });

    expect(getAccess().isPlus).toBe(false);

    useStretch.setState({ access: undefined });
    await comeToFront();

    expect(useStretch.getState().access).toBeDefined();
  });

  it('follows a link that opened the app', async () => {
    firstLink.mockResolvedValue('stretch://test/day30?open=Insights');
    await openApp();

    await expect(
      screen.findByText('Your last two weeks'),
    ).resolves.toBeTruthy();
  });

  it('follows a link while it is open', async () => {
    await openApp();
    await openLink('stretch://test/day2?open=You');

    await fireEvent.press(await screen.findByText('Test menu'));

    await expect(
      screen.findByText('Day 30: streak 25, level 4'),
    ).resolves.toBeTruthy();
  });
});
