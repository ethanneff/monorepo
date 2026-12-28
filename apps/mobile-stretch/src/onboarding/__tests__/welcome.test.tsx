import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { useStatus } from '@/data/status';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { standIn } from '@/testing/purchases';
import { setTextSize } from '@/ui/testing';
import { openOnboarding, press } from '../testing/tools';

describe('welcome, for someone who used Stretch before', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setTextSize(1);
    useStretch.getState().actions.removeAll();
  });

  afterEach(() => {
    standIn.set('free');
    useStatus.setState({ user: undefined });
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('opens sign-in for someone with an account', async () => {
    await openOnboarding();
    await press('Sign in');

    expect(screen.getByText('SignIn {}')).toBeTruthy();
  });

  it('says who is signed in, and where that can be changed', async () => {
    useStretch.setState({ owner: 'ann' });
    useStatus.setState({ user: { email: 'ann@example.com', id: 'ann' } });
    await openOnboarding();

    expect(
      screen.getByText(
        'You’re signed in as ann@example.com, so your days are backed up.',
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull();

    await press('Your account');

    expect(screen.getByText('Account {}')).toBeTruthy();
  });

  it('brings a plan back before anything else, and says so', async () => {
    standIn.set('plus');
    jest.spyOn(services.purchases, 'restore').mockResolvedValue();
    await openOnboarding();
    await press('Restore purchases');

    expect(screen.getByText(/^Stretch\+ is on/u)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
  });

  it('says when there is no plan to restore', async () => {
    standIn.set('free');
    await openOnboarding();
    await press('Restore purchases');

    expect(screen.getByText(/has no Stretch\+ for you/u)).toBeTruthy();
  });

  it('says when the store can’t be reached', async () => {
    standIn.set('offline');
    await openOnboarding();
    await press('Restore purchases');

    expect(screen.getByText(/^We couldn’t reach /u)).toBeTruthy();
  });
});
