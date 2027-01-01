import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import { sendCode, signIn, signOut } from '@/data/account';
import { useStretch } from '@/store/store';
import { supabase } from '@/testing/accountServices';
import { clearBackend, CODE } from '@/testing/backend';
import { standIn } from '@/testing/purchases';
import { answer, pressAndGo, setTextSize } from '@/ui/testing';
import { DeleteAccountScreen } from '../DeleteAccount';
import { SignOutScreen } from '../SignOut';
import { settle, show } from '../testing';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../../data/client', () =>
  jest.requireActual('@/testing/accountServices'),
);

const get = () => useStretch.getState();

const press = async (name: string) => {
  await pressAndGo(screen.getByRole('button', { name }));
  await settle();
};

const sayYes = async () => {
  await answer('Delete');
  await settle();
};

const signInAs = async (email: string) => {
  await sendCode(email);
  await signIn(email, CODE);
};

describe('deleting where others kept their days', () => {
  beforeEach(async () => {
    setTextSize(1);
    clearBackend();
    standIn.set('free');
    get().actions.removeAll({ withPutAway: true });
    get().actions.finishOnboarding();
    get().actions.finish(get().actions.openToday(true).id, { note: 'Mine' });
    await signInAs('ann@example.com');
    await signOut('keep');
    // The phone hears of it a moment later.
    await settle();
  });

  afterEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await supabase.auth.stopAutoRefresh();
  });

  it('says first that it also deletes days of someone who signed out', async () => {
    await show(<DeleteAccountScreen />);

    expect(
      screen.getByText(
        /^This also deletes 1 day from an account that signed out here\./u,
      ),
    ).toBeTruthy();

    await press('Delete everything');

    expect(
      screen.getByText(/^This includes 1 day from an account that signed out/u),
    ).toBeTruthy();

    await sayYes();

    await expect(
      screen.findByText(/^Nothing is left on this phone/u),
    ).resolves.toBeTruthy();

    // The box outlives the screen.
    await answer('OK');

    expect(get().actions.countPutAway()).toBe(0);
  });

  it('says that days of someone else stay when an account is deleted', async () => {
    await signInAs('bob@example.com');
    await show(<DeleteAccountScreen />);

    expect(
      screen.getByText(
        /^This leaves 1 day from an account that signed out here\./u,
      ),
    ).toBeTruthy();

    await press('Delete my account');
    await sayYes();

    await expect(
      screen.findByText(
        /Still on this phone: 1 day from an account that signed out here\.$/u,
      ),
    ).resolves.toBeTruthy();

    // The box outlives the screen.
    await answer('OK');

    expect(get().actions.countPutAway()).toBe(1);
  });

  it('says that they stay when someone else removes their own', async () => {
    await signInAs('bob@example.com');
    await show(<SignOutScreen />);

    expect(screen.queryByText(/^This leaves/u)).toBeNull();

    await fireEvent.press(screen.getByRole('radio', { name: /^Remove them/u }));

    expect(
      screen.getByText(/^This leaves 1 day from an account/u),
    ).toBeTruthy();
  });
});
