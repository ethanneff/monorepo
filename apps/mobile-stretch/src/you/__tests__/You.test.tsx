import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, cleanup, fireEvent, screen } from '@testing-library/react-native';
import { forgetHeld, startAnalytics, track } from '@/analytics';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { standIn } from '@/testing/purchases';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { settle, show } from '../testing';
import { YouScreen } from '../You';

const get = () => useStretch.getState();

const press = async (role: string, name: RegExp | string) => {
  await fireEvent.press(screen.getByRole(role, { name }));
};

describe('the You tab', () => {
  beforeEach(async () => {
    setTextSize(1);
    await runScenario('day30');
  });

  afterEach(async () => {
    await cleanup();
    forgetHeld();
    standIn.set('free');
  });

  it('shows how far someone has come', async () => {
    await show(<YouScreen />);

    expect(
      screen.getByLabelText(/^Level 4, \d+ points to level 5/u),
    ).toBeTruthy();
    expect(screen.getByLabelText('25 days in a row')).toBeTruthy();
    expect(screen.getByLabelText('25 days in all')).toBeTruthy();
    expect(screen.getByLabelText(/^Social, 95 points, level 2/u)).toBeTruthy();
  });

  it('looks right before the first challenge', async () => {
    await runScenario('new');
    await show(<YouScreen />);

    expect(screen.getByLabelText('Level 1, 50 points to level 2')).toBeTruthy();
    expect(screen.getByLabelText('0 days in a row')).toBeTruthy();
    expect(
      screen.getByLabelText(/Finish a challenge to start it/u),
    ).toBeTruthy();
  });

  it.each([
    ['free', /^Your plan, Free$/u],
    ['trial', /Trial, then \$39\.99 on /u],
    ['plus', /Renews on /u],
    ['cancelled', /Ends on /u],
    ['expired', /^Your plan, Free$/u],
    ['refunded', /^Your plan, Free. Your last payment was refunded$/u],
    ['offline', /We can’t check right now/u],
    ['grace', /^Manage subscription, On for now/u],
    ['hold', /^Your plan, Free. Your last payment didn’t go through/u],
  ] as const)('says how Stretch+ is when it is %s', async (state, words) => {
    await runScenario(state);
    await show(<YouScreen />);

    await expect(
      screen.findByRole('button', { name: words }),
    ).resolves.toBeTruthy();
  });

  it('shows what a trial gave so far', async () => {
    await runScenario('day14', { store: 'trial' });
    get().actions.finish(get().actions.openToday(true).id, {});
    await show(<YouScreen />);
    await press('button', 'Your trial so far, 1 day and 1 memory');

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('TrialGains');
  });

  it('opens the offer for someone free, and the store for a member', async () => {
    const manage = jest.spyOn(services.purchases, 'manage');

    await show(<YouScreen />);
    await press('button', /^Your plan/u);

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Offer', {
      trigger: 'feature',
    });

    await act(() => runScenario('plus'));
    await fireEvent.press(
      await screen.findByRole('button', { name: /^Manage subscription/u }),
    );

    expect(manage).toHaveBeenCalledTimes(1);
  });

  it('stops statistics at once, before anything else is sent', async () => {
    const enable = jest.spyOn(services.analytics, 'setEnabled');
    const send = jest.spyOn(services.analytics, 'track');
    const stop = startAnalytics();

    get().actions.setStatistics(true);
    await show(<YouScreen />);
    await press('switch', 'Usage statistics');
    track('recap_viewed', { active_days: 1 });
    stop();

    expect(enable).toHaveBeenLastCalledWith(false);
    expect(send).not.toHaveBeenCalled();
    expect(
      screen.getByRole('switch', { name: 'Usage statistics' }),
    ).not.toBeChecked();
    expect(
      screen.getByText(
        'We don’t count what you do in Stretch. If it breaks, it sends a report that doesn’t say who you are.',
      ),
    ).toBeTruthy();
  });

  it('says what restoring found', async () => {
    await show(<YouScreen />);
    await press('button', /^Restore purchases/u);
    await settle();

    expect(
      screen.getByText(/has no Stretch\+ plan for the account/u),
    ).toBeTruthy();
  });

  it('shows statistics as off until someone turns them on', async () => {
    useStretch.setState({ settings: {} });
    await show(<YouScreen />);

    expect(
      screen.getByRole('switch', { name: 'Usage statistics' }),
    ).not.toBeChecked();

    await press('switch', 'Usage statistics');

    expect(get().settings.statistics).toBe(true);
  });

  it.each([
    ['denied', 'Daily reminder, Your phone is blocking it, Off'],
    ['unasked', 'Daily reminder, Your phone hasn’t allowed it yet, Off'],
    ['granted', 'Daily reminder, 9:00 AM'],
  ] as const)(
    'says whether the reminder comes when the phone says %s',
    async (permission, name) => {
      jest
        .spyOn(services.reminders, 'getPermission')
        .mockResolvedValueOnce(permission);
      await show(<YouScreen />);

      await expect(screen.findByRole('button', { name })).resolves.toBeTruthy();
    },
  );

  it('leads to help and a way to write to us', async () => {
    await show(<YouScreen />);
    await press('button', /^Help and contact/u);

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Help');
  });

  it('calls days in a row the same everywhere', async () => {
    await show(<YouScreen />);

    expect(screen.getByLabelText('25 most in a row')).toBeTruthy();
    expect(screen.queryByLabelText(/\brun\b|streak/iu)).toBeNull();
  });

  it('asks someone who was signed out to sign in again', async () => {
    useStretch.setState({ owner: 'ann' });

    const { useStatus } =
      jest.requireActual<typeof import('@/data/status')>('@/data/status');

    useStatus.setState({ user: null });
    await show(<YouScreen />);
    await press('button', /^Sign in again/u);

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('SignIn');
  });
});
