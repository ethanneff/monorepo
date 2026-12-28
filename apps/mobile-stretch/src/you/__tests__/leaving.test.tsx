import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { shareAsync } from 'expo-sharing';
// eslint-disable-next-line no-restricted-imports -- the screen asks with it
import { Alert } from 'react-native';
import { sendCode, signIn } from '@/data/account';
import { useStatus } from '@/data/status';
import { syncNow } from '@/data/sync';
import { useStretch } from '@/store/store';
import { supabase } from '@/testing/accountServices';
import { clearBackend, CODE } from '@/testing/backend';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { standIn } from '@/testing/purchases';
import { noop, setTextSize } from '@/ui/testing';
import { AccountScreen } from '../Account';
import { DeleteAccountScreen } from '../DeleteAccount';
import { ExportScreen } from '../Export';
import { SignOutScreen } from '../SignOut';
import { settle, show } from '../testing';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../../data/client', () =>
  jest.requireActual('@/testing/accountServices'),
);

const get = () => useStretch.getState();

const press = async (name: RegExp | string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await settle();
};

const pick = async (name: RegExp | string) => {
  await fireEvent.press(screen.getByRole('radio', { name }));
};

/** What the server still holds for someone, as a new phone would see it. */
const getSaved = async () => {
  await cleanup();
  await sendCode('ann@example.com');
  await signIn('ann@example.com', CODE);

  return Object.values(get().entries).map(({ note }) => note);
};

const backToStart = expect.objectContaining({ routes: [{ name: 'Welcome' }] });

const ask = jest.spyOn(Alert, 'alert').mockImplementation(noop);

const sayYes = async () => {
  ask.mock.lastCall?.[2]?.at(1)?.onPress?.();
  await settle();
};

describe('leaving', () => {
  beforeEach(async () => {
    setTextSize(1);
    clearBackend();
    standIn.set('free');
    get().actions.removeAll();
    await syncNow();
    get().actions.finishOnboarding();
    get().actions.finish(get().actions.openToday(true).id, { note: 'Mine' });
    await getSaved();
  });

  afterEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await supabase.auth.stopAutoRefresh();
  });

  it('keeps the days for the same person', async () => {
    await show(<SignOutScreen />);
    await press('Sign out');
    await waitFor(() => {
      expect(fakeNavigation.reset).toHaveBeenCalledWith(backToStart);
    });

    expect(get().entries).toStrictEqual({});
    await expect(getSaved()).resolves.toStrictEqual(['Mine']);
  });

  it('warns about what is not backed up before removing it', async () => {
    standIn.set('offline');
    get().actions.setReminder(undefined);

    const [{ id }] = Object.values(get().entries);

    useStretch.setState((state) => {
      state.entries[id].note = 'Changed';
      state.entries[id].updatedAt += 1;
    });
    await show(<SignOutScreen />);

    expect(screen.queryByText(/Not backed up yet/v)).toBeNull();

    await pick(/^Remove them/v);

    expect(screen.getByText(/Not backed up yet: 1 change/v)).toBeTruthy();
  });

  it('shows whether the backup works, and tries again', async () => {
    standIn.set('offline');
    await show(<AccountScreen />);

    await expect(screen.findByText(/^You’re offline/v)).resolves.toBeTruthy();

    standIn.set('free');
    await press('Try again');

    await expect(
      screen.findByLabelText('Backed up, Just now'),
    ).resolves.toBeTruthy();
    expect(screen.getByText('ann@example.com')).toBeTruthy();
  });

  it('deletes only after a second yes, from the phone and the server', async () => {
    await show(<DeleteAccountScreen />);

    expect(screen.getByLabelText(/doesn’t cancel Stretch\+/v)).toBeTruthy();

    await press('Delete my account');

    expect(Object.keys(get().entries)).toHaveLength(1);

    await sayYes();
    await waitFor(() => {
      expect(fakeNavigation.reset).toHaveBeenCalledWith(backToStart);
    });

    expect(ask).toHaveBeenLastCalledWith(
      'Everything is deleted',
      expect.stringContaining('in your account'),
    );
    await expect(getSaved()).resolves.toStrictEqual([]);
  });

  it('says that nothing was deleted when it could not be', async () => {
    standIn.set('offline');
    await show(<DeleteAccountScreen />);
    await press('Delete my account');
    await sayYes();

    await expect(
      screen.findByText(/^Nothing was deleted\. You’re offline/v),
    ).resolves.toBeTruthy();
    expect(Object.keys(get().entries)).toHaveLength(1);
  });

  it('says that the backup stays when someone was signed out', async () => {
    useStatus.setState({ user: null });
    await show(<DeleteAccountScreen />);

    expect(screen.getByText(/only deletes what’s on this phone/v)).toBeTruthy();

    await press('Sign in');

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('SignIn');
  });

  it('hands over the export, and says when it fails', async () => {
    await show(<ExportScreen />);
    await press('Export my days');

    expect(shareAsync).toHaveBeenCalledWith(
      expect.stringMatching(/Stretch \d{4}-\d{2}-\d{2}$/v),
    );

    jest.mocked(shareAsync).mockRejectedValueOnce(new Error('no'));
    await press('Export my days');

    await expect(
      screen.findByText(/^The export didn’t work/v),
    ).resolves.toBeTruthy();
  });
});
