import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { type Subscription } from '@shared/services';
import { now } from '@shared/time';
import { cleanup, screen, waitFor } from '@testing-library/react-native';
import { sendCode, signIn } from '@/data/account';
import { useStretch } from '@/store/store';
import { supabase } from '@/testing/accountServices';
import { clearBackend, CODE } from '@/testing/backend';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { standIn } from '@/testing/purchases';
import { useQuestions } from '@/ui/confirm';
import { answer, pressAndGo, setTextSize } from '@/ui/testing';
import { DeleteAccountScreen } from '../DeleteAccount';
import { settle, show } from '../testing';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../../data/client', () =>
  jest.requireActual('@/testing/accountServices'),
);

const CHARGED =
  /doesn’t cancel your Oddquest\+ plan\. You’ll be charged for it until you cancel it in iPhone Settings\.$/u;

const pay = (plan: Partial<Subscription>) => {
  useStretch.setState({
    access: {
      checkedAt: now(),
      subscription: {
        isActive: true,
        isTrial: false,
        willRenew: true,
        ...plan,
      },
    },
  });
};

const askToDelete = async () => {
  await pressAndGo(screen.getByRole('button', { name: 'Delete my account' }));
  await settle();
};

describe('deleting an account', () => {
  beforeEach(async () => {
    setTextSize(1);
    clearBackend();
    standIn.set('free');
    useStretch.getState().actions.removeAll();
    await sendCode('ann@example.com');
    await signIn('ann@example.com', CODE);
  });

  afterEach(async () => {
    useQuestions.setState([], true);
    await cleanup();
  });

  afterAll(async () => {
    await supabase.auth.stopAutoRefresh();
  });

  it('stays the same page until it is left', async () => {
    await show(<DeleteAccountScreen />);
    await askToDelete();
    await answer('Delete');
    await waitFor(() => {
      expect(fakeNavigation.reset).toHaveBeenCalledTimes(1);
    });
    await answer('OK');

    expect(useStretch.getState().owner).toBeUndefined();
    expect(screen.getByText('Delete your account?')).toBeTruthy();
    expect(screen.getByText(/^Another phone you used Oddquest/u)).toBeTruthy();
    expect(
      screen.getByRole('button', { busy: true, name: 'Delete my account' }),
    ).toBeTruthy();
  });

  it.each([
    ['a plan', {}],
    ['a failed payment', { paymentFailed: true, willRenew: false }],
  ])('says twice that %s goes on', async (_what, plan) => {
    pay(plan);
    await show(<DeleteAccountScreen />);

    expect(screen.getAllByText(CHARGED)).toHaveLength(1);

    await askToDelete();

    expect(screen.getAllByText(CHARGED)).toHaveLength(2);
  });

  it('says twice that a trial turns into a plan', async () => {
    pay({ isTrial: true });
    await show(<DeleteAccountScreen />);
    await askToDelete();

    expect(
      screen.getAllByText(
        /doesn’t cancel your free trial\. You’ll be charged when it ends/u,
      ),
    ).toHaveLength(2);
  });

  it.each([
    ['a cancelled trial', { isTrial: true, willRenew: false }],
    ['a cancelled plan', { willRenew: false }],
    ['no plan', { isActive: false, willRenew: false }],
  ])('only says how it works with %s', async (_what, plan) => {
    pay(plan);
    await show(<DeleteAccountScreen />);

    expect(screen.getByText(/If you pay for it, cancel in/u)).toBeTruthy();
    expect(screen.queryByText(CHARGED)).toBeNull();
  });
});
