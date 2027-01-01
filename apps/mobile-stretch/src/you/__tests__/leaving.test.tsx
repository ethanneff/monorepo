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
import { Platform } from 'react-native';
import { sendCode, signIn } from '@/data/account';
import { useStatus } from '@/data/status';
import { syncNow } from '@/data/sync';
import { privacy } from '@/legal/privacy';
import { useStretch } from '@/store/store';
import { supabase } from '@/testing/accountServices';
import { clearBackend, CODE } from '@/testing/backend';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { standIn } from '@/testing/purchases';
import { answer, pressAndGo, setTextSize } from '@/ui/testing';
import { AccountScreen } from '../Account';
import { DeleteAccountScreen } from '../DeleteAccount';
import { ExportScreen } from '../Export';
import * as sharing from '../shareFolder';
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
  await pressAndGo(screen.getByRole('button', { name }));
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

const sayYes = async () => {
  await answer('Delete');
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
    jest.restoreAllMocks();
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

    expect(screen.queryByText(/Not backed up yet/u)).toBeNull();

    await pick(/^Remove them/u);

    expect(screen.getByText(/Not backed up yet: 1 change/u)).toBeTruthy();
  });

  it('shows whether the backup works, and tries again', async () => {
    standIn.set('offline');
    await show(<AccountScreen />);

    await expect(screen.findByText(/^You’re offline/u)).resolves.toBeTruthy();

    standIn.set('free');
    await press('Try again');

    await expect(
      screen.findByLabelText('Backed up, Just now'),
    ).resolves.toBeTruthy();
    expect(screen.getByText('ann@example.com')).toBeTruthy();
  });

  it('deletes only after a second yes, from the phone and the server', async () => {
    await show(<DeleteAccountScreen />);

    expect(screen.getByLabelText(/doesn’t cancel Oddquest\+/u)).toBeTruthy();

    await press('Delete my account');

    expect(Object.keys(get().entries)).toHaveLength(1);

    await sayYes();
    await waitFor(() => {
      expect(fakeNavigation.reset).toHaveBeenCalledWith(backToStart);
    });

    expect(
      screen.getByText(
        'Nothing of yours is left on this phone or in your account. We asked Google, PostHog, and RevenueCat to delete what they hold under it, which can take about two months.',
      ),
    ).toBeTruthy();

    await answer('OK');

    await expect(getSaved()).resolves.toStrictEqual([]);
  });

  it('says that another phone keeps its copy, as the policy does', async () => {
    const words = /^Another phone you used Oddquest on keeps its own copy/u;

    await show(<DeleteAccountScreen />);

    expect(screen.getByText(words)).toBeTruthy();
    expect(privacy.sections.flatMap(({ blocks }) => blocks)).toContainEqual(
      expect.stringMatching(words),
    );

    await cleanup();
    get().actions.removeAll();
    await show(<DeleteAccountScreen />);

    expect(screen.queryByText(words)).toBeNull();
  });

  it('says that nothing was deleted when it could not be', async () => {
    standIn.set('offline');
    await show(<DeleteAccountScreen />);
    await press('Delete my account');
    await sayYes();

    await expect(
      screen.findByText(/^Nothing was deleted\. You’re offline/u),
    ).resolves.toBeTruthy();
    expect(Object.keys(get().entries)).toHaveLength(1);
  });

  it('says that the backup stays when someone was signed out', async () => {
    useStatus.setState({ user: null });
    await show(<DeleteAccountScreen />);

    expect(screen.getByText(/only deletes what’s on this phone/u)).toBeTruthy();

    await press('Sign in');

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('SignIn');
  });

  it('says what stays with others and for how long, as the policy does', async () => {
    await show(<DeleteAccountScreen />);

    const policy = JSON.stringify(privacy);
    const facts = [
      'about two months',
      'error reports, after about 90 days',
      'after 14 months at most',
      'for about 9 months',
      'Google, PostHog, and RevenueCat',
    ];

    expect(
      facts.filter((fact) => !screen.queryByText(new RegExp(fact, 'u'))),
    ).toStrictEqual([]);
    expect(facts.filter((fact) => !policy.includes(fact))).toStrictEqual([]);
  });

  it('says what stays for someone without an account', async () => {
    get().actions.removeAll();
    await show(<DeleteAccountScreen />);

    expect(screen.getByText(/after about 90 days/u)).toBeTruthy();
    expect(screen.getByText(/with the order number/u)).toBeTruthy();
    expect(screen.queryByText(/about two months/u)).toBeNull();
  });

  it('says how long the sign-in emails stay, only with an account', async () => {
    await show(<DeleteAccountScreen />);

    expect(screen.getByText(/^Resend keeps the sign-in emails/u)).toBeTruthy();

    await cleanup();
    get().actions.removeAll();
    await show(<DeleteAccountScreen />);

    expect(screen.queryByText(/Resend/u)).toBeNull();
  });

  it('hands over the export, and says when it fails', async () => {
    await show(<ExportScreen />);
    await press('Export my days');

    expect(shareAsync).toHaveBeenCalledWith(
      expect.stringMatching(/Oddquest \d{4}-\d{2}-\d{2}$/u),
    );
    // An iPhone doesn't tell whether a place was picked.
    expect(screen.getByText(/^If you picked a place/u)).toBeTruthy();

    jest.mocked(shareAsync).mockRejectedValueOnce(new Error('no'));
    await press('Export my days');

    await expect(
      screen.findByText(/^The export didn’t work/u),
    ).resolves.toBeTruthy();
    expect(screen.queryByText(/^If you picked a place/u)).toBeNull();
  });

  it('says on Android to pick or make a folder', async () => {
    await show(<ExportScreen />);

    expect(screen.queryByText(/make a new folder/u)).toBeNull();

    await screen.unmount();
    const phone = jest.replaceProperty(Platform, 'OS', 'android');
    await show(<ExportScreen />);
    phone.restore();

    expect(screen.getByText(/make a new folder/u)).toBeTruthy();
  });

  it.each([
    ['done', /^Your copy is saved in the folder you picked/u],
    ['cancelled', /^Nothing was saved/u],
  ] as const)(
    'says how the export on Android ended: %s',
    async (end, words) => {
      jest.spyOn(sharing, 'shareFolder').mockResolvedValue(end);
      await show(<ExportScreen />);
      await press('Export my days');

      expect(screen.getByText(words)).toBeTruthy();
    },
  );
});
