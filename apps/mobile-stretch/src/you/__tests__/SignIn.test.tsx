import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { setClockOffset } from '@shared/time';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { signOut } from '@/data/account';
import { syncNow } from '@/data/sync';
import { useStretch } from '@/store/store';
import { type Reminder } from '@/store/types';
import { services, supabase } from '@/testing/accountServices';
import { clearBackend, CODE } from '@/testing/backend';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { standIn } from '@/testing/purchases';
import { SignInScreen } from '../SignIn';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../../data/client', () =>
  jest.requireActual('@/testing/accountServices'),
);

const SENT = 'Check your email';
const WRONG = /doesn’t match/u;

const press = async (name: RegExp | string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
};

const askForCode = async () => {
  await render(<SignInScreen />);
  await fireEvent.changeText(
    screen.getByLabelText('Email address'),
    'ann@example.com',
  );
  await press('Email me a code');

  await screen.findByText(SENT);
};

const type = async (code: string) => {
  await fireEvent.changeText(screen.getByLabelText('Code'), code);
};

const comeBack = async (reminder?: Reminder) => {
  const { actions } = useStretch.getState();

  actions.finishOnboarding();
  actions.setReminder(reminder);
  await askForCode();
  await type(CODE);
  await waitFor(() => {
    expect(fakeNavigation.replace).toHaveBeenCalledWith('Account');
  });
  await screen.unmount();
  await act(async () => {
    await signOut('remove');
  });

  await askForCode();
  await type(CODE);
};

const seeTabs = () =>
  waitFor(() => {
    expect(fakeNavigation.reset).toHaveBeenCalledWith(
      expect.objectContaining({ routes: [{ name: 'Tabs' }] }),
    );
  });

describe('signing in', () => {
  beforeEach(async () => {
    clearBackend();
    standIn.set('free');
    await syncNow();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    setClockOffset(0);
    standIn.set('free');
    await act(async () => {
      await signOut('remove');
    });
  });

  afterAll(async () => {
    await supabase.auth.stopAutoRefresh();
  });

  it('says what is backed up, and that photos stay', async () => {
    await render(<SignInScreen />);

    expect(screen.getByLabelText(/Saved to your account/u)).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/Photos stay on this phone/u),
    ).toBeOnTheScreen();
  });

  it('asks for a real address before it sends anything', async () => {
    await render(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email address'), 'ann@');
    await press('Email me a code');

    expect(screen.getByText(/look like an email/u)).toBeOnTheScreen();
    expect(screen.queryByText(SENT)).not.toBeOnTheScreen();
  });

  it('keeps the address when the phone is offline', async () => {
    standIn.set('offline');
    await render(<SignInScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Email address'),
      'ann@example.com',
    );
    await press('Email me a code');

    await expect(
      screen.findByText(/You’re offline/u),
    ).resolves.toBeOnTheScreen();
    expect(screen.getByLabelText('Email address').props.value).toBe(
      'ann@example.com',
    );
  });

  it('signs in by itself once a pasted code is whole', async () => {
    useStretch.getState().actions.finishOnboarding();
    await askForCode();
    await type(`Your code: ${CODE.slice(0, 3)} ${CODE.slice(3)}`);

    await waitFor(() => {
      expect(fakeNavigation.replace).toHaveBeenCalledWith('Account');
    });

    expect(useStretch.getState().owner).toBeDefined();
  });

  it('explains a wrong code, and takes the right one after it', async () => {
    useStretch.getState().actions.finishOnboarding();
    await askForCode();
    await type('999999');

    await expect(screen.findByText(WRONG)).resolves.toBeOnTheScreen();
    expect(screen.getByLabelText('Code').props.value).toBe('999999');

    // Without deleting the wrong one first.
    await type(`999999${CODE}`);

    await waitFor(() => {
      expect(fakeNavigation.replace).toHaveBeenCalledWith('Account');
    });

    expect(useStretch.getState().owner).toBeDefined();
  });

  it('checks a code once for two quick taps', async () => {
    await askForCode();
    await type('000000');
    await screen.findByText(WRONG);

    const verify = jest.spyOn(services.auth, 'verifyCode');
    const { onClick } = screen.getByRole('button', { name: 'Sign in' })
      .props as { onClick: (event: object) => void };

    await act(() => {
      onClick({});
      onClick({});
    });
    await screen.findByText(WRONG);

    expect(verify).toHaveBeenCalledTimes(1);
  });

  it('says when a code is too old', async () => {
    await askForCode();

    setClockOffset(61 * 60 * 1000);
    await type(CODE);

    await expect(screen.findByText(/too old/u)).resolves.toBeOnTheScreen();
  });

  it('sends a new code only after a minute', async () => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'setImmediate'] });
    await askForCode();

    expect(screen.getByText('New code in 60 seconds')).toBeOnTheScreen();
    expect(screen.queryByText('Send a new code')).not.toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(61_000));
    await press('Send a new code');

    await expect(
      screen.findByText(/We sent a new code/u),
    ).resolves.toBeOnTheScreen();
    expect(screen.queryByText('Send a new code')).not.toBeOnTheScreen();
  });

  it('still waits for the code after the phone closed the app', async () => {
    await askForCode();
    await screen.unmount();
    await render(<SignInScreen />);

    expect(screen.getByText(SENT)).toBeOnTheScreen();

    await press('Use another email address');

    expect(screen.getByLabelText('Email address').props.value).toBe(
      'ann@example.com',
    );
  });

  it('takes a screen reader back to the page for the address', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');

    await askForCode();
    focus.mockClear();
    await press('Use another email address');
    await waitFor(() => {
      expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');
    });

    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('tells someone new that the account is empty, and goes on from there', async () => {
    await askForCode();
    await type(CODE);

    await expect(
      screen.findByText(/Nothing is saved in this account yet/u),
    ).resolves.toBeOnTheScreen();

    await press('Let’s start');

    expect(fakeNavigation.reset).toHaveBeenCalledWith(
      expect.objectContaining({
        index: 1,
        routes: [{ name: 'Welcome' }, { name: 'Interests' }],
      }),
    );
  });

  describe('on a new phone', () => {
    it('brings someone back past onboarding', async () => {
      await comeBack();
      await seeTabs();

      expect(useStretch.getState().owner).toBeDefined();
    });

    it('asks for the reminder they had, which this phone doesn’t allow yet', async () => {
      const permission = jest
        .spyOn(services.reminders, 'getPermission')
        .mockResolvedValue('unasked');

      await comeBack({ hour: 19, minute: 0 });

      await expect(
        screen.findByText('Your days are back'),
      ).resolves.toBeOnTheScreen();
      expect(fakeNavigation.reset).not.toHaveBeenCalled();

      permission.mockResolvedValue('granted');
      await press('Remind me at 7:00 PM');
      await seeTabs();

      expect(useStretch.getState().reminder).toStrictEqual({
        hour: 19,
        minute: 0,
      });
    });

    it('goes on without it, and leaves it on for their other phone', async () => {
      jest
        .spyOn(services.reminders, 'getPermission')
        .mockResolvedValue('unasked');
      await comeBack({ hour: 19, minute: 0 });
      await screen.findByText('Your days are back');
      await press('Not on this phone');
      await seeTabs();

      expect(useStretch.getState().reminder).toBeDefined();
    });
  });
});
