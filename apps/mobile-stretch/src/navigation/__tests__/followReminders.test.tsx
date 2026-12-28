import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { App } from '@/App';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';

const onOpen = jest.spyOn(services.reminders, 'onOpen');
const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
const stop = jest.fn();

const settle = async () => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
  });
};

/** Opens the app, by tapping a reminder when there is an ID. */
const openApp = async (id?: string) => {
  onOpen.mockImplementation((listener) => {
    if (id !== undefined) listener(id);

    return stop;
  });

  const view = await render(<App />);

  await settle();

  return view;
};

const tap = async (id: string) => {
  await act(() => {
    onOpen.mock.lastCall?.[0](id);
  });
  await settle();
};

const isTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`, 'u') }).props
    .accessibilityState as { selected?: boolean };

describe('a tapped reminder', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    setTextSize(1);
    await runScenario('day14', { store: 'trial' });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('opens today’s challenge from a closed app', async () => {
    await openApp('day-2026-12-28');

    expect(isTab('Today').selected).toBe(true);
    expect(screen.getByRole('button', { name: 'Done it' })).toBeTruthy();
  });

  it('opens today’s challenge from wherever the app was', async () => {
    await openApp();
    await tap('trial');

    expect(screen.getByText('What happens next')).toBeTruthy();

    await tap('day-2026-12-29');

    expect(isTab('Today').selected).toBe(true);
    expect(screen.queryByText('What happens next')).toBeNull();
  });

  it('opens what the trial gave, with the plan behind it', async () => {
    await openApp('trial');

    expect(screen.getByText('What happens next')).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Keep Stretch+' }),
    );
    await settle();

    expect(isTab('You').selected).toBe(true);

    await fireEvent(
      screen.getByRole('button', { name: /^Manage subscription/u }),
      'layout',
      { nativeEvent: { layout: { height: 200, width: 327, x: 24, y: 600 } } },
    );

    expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');
  });

  it('gives the challenge to someone who left at the offer', async () => {
    await runScenario('day14');
    useStretch.setState({ onboarding: { step: 'offer' } });
    await openApp('day-2026-12-28');

    expect(isTab('Today').selected).toBe(true);
    expect(useStretch.getState().onboarding.finishedAt).toBeDefined();
  });

  it('skips no question of the first visit', async () => {
    await runScenario('new');
    await openApp('day-2026-12-28');

    expect(screen.getByText('Get started')).toBeTruthy();
  });

  it('stops listening when the app closes', async () => {
    const { unmount } = await openApp();

    await unmount();

    expect(stop).toHaveBeenCalledTimes(1);
  });
});
