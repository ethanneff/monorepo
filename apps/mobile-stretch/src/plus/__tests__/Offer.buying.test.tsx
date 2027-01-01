import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, AppState } from 'react-native';
import { getAccess } from '@/access';
import { refreshReminders } from '@/reminders';
import { services } from '@/services';
import { standIn } from '@/testing/purchases';
import { openOffer, press, setStore, settle, startOver } from '../testing';

const track = jest.spyOn(services.analytics, 'track');
const purchase = jest.spyOn(services.purchases, 'purchase');
const restore = jest.spyOn(services.purchases, 'restore');

const TRY = 'Try 14 days free';
const WELCOME = 'Welcome to Oddquest+';

describe('buying from the offer', () => {
  beforeEach(startOver);

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts one trial however fast someone taps', async () => {
    await openOffer({ feature: 'search', trigger: 'feature' });

    const { onClick } = screen.getByRole('button', { name: TRY }).props as {
      onClick: () => void;
    };

    // Both taps land before the button can show that it is busy.
    await act(() => {
      onClick();
      onClick();
    });
    await settle();

    expect(purchase).toHaveBeenCalledTimes(1);
    expect(getAccess().subscription.isTrial).toBe(true);
    expect(screen.getByText(WELCOME)).toBeTruthy();
    expect(track).toHaveBeenCalledWith(
      'trial_started',
      expect.objectContaining({
        plan: 'year',
        trigger: 'feature',
      }),
    );
    expect(track).not.toHaveBeenCalledWith('offer_closed', expect.anything());
  });

  it('comes back from a cancelled sheet with the plan still chosen', async () => {
    purchase.mockResolvedValueOnce('cancelled');
    await openOffer();
    await fireEvent.press(screen.getAllByRole('radio')[1]);
    await press('Subscribe');

    expect(screen.getByText(/You haven’t subscribed/u)).toBeTruthy();
    expect(screen.getAllByRole('radio')[1]).toHaveProp('accessibilityState', {
      checked: true,
    });
    expect(track).toHaveBeenCalledWith('purchase_cancelled', expect.anything());
  });

  it('says what happened after a failure, and can try again', async () => {
    await setStore('failing');
    await openOffer();
    await press(TRY);

    expect(screen.getByText(/That didn’t go through/u)).toBeTruthy();
    expect(track).toHaveBeenCalledWith(
      'purchase_failed',
      expect.objectContaining({
        plan: 'year',
        trigger: 'feature',
      }),
    );

    purchase.mockResolvedValueOnce('cancelled');
    await press(TRY);

    expect(purchase).toHaveBeenCalledTimes(2);
  });

  it('never asks to buy again while the store confirms', async () => {
    purchase.mockResolvedValueOnce('purchased');
    await openOffer();
    await press(TRY);

    expect(screen.getByText(/still has to confirm it/u)).toBeTruthy();
    expect(screen.queryByRole('button', { name: TRY })).toBeNull();
    expect(screen.queryByText(/turned down/u)).toBeNull();

    standIn.set('trial');
    await press('Check again');

    expect(screen.getByText(WELCOME)).toBeTruthy();
  });

  it('has a calm state for a payment that waits to be approved', async () => {
    await setStore('pending');

    const { getPath } = await openOffer();

    await press(TRY);

    expect(screen.getByText('Your payment is on its way')).toBeTruthy();
    expect(screen.queryByText(/didn’t go through|try again/iu)).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(track.mock.calls.map(([name]) => name)).toStrictEqual([
      'offer_viewed',
      'purchase_started',
      'purchase_pending',
    ]);

    await press('Carry on with the free plan');

    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('does not offer or count it again while the payment waits', async () => {
    await setStore('pending');
    await openOffer();
    await press(TRY);
    await press('Carry on with the free plan');
    await screen.unmount();
    jest.clearAllMocks();
    await openOffer({ feature: 'search', trigger: 'feature' });

    expect(screen.getByText('Your payment is on its way')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: TRY })).toBeNull();
    expect(track).not.toHaveBeenCalled();
  });

  it('shows the plans again when the payment was turned down', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');

    await setStore('pending');
    await openOffer();
    await press(TRY);

    expect(screen.getByText(/or you could pay twice/u)).toBeTruthy();

    focus.mockClear();
    await press('It was turned down. Choose a plan');

    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(focus).toHaveBeenCalledTimes(1);

    // The first one went through after all.
    await act(() => setStore('trial'));
    await settle();

    expect(screen.getByText(WELCOME)).toBeTruthy();
  });

  it('opens Oddquest+ by itself once the payment is approved', async () => {
    await setStore('pending');
    await openOffer();
    await press(TRY);
    await act(() => setStore('trial'));
    await settle();

    expect(screen.getByText(WELCOME)).toBeTruthy();
  });

  it('has the way to restore in the message that names it', async () => {
    await setStore('failing');
    await openOffer();
    await press(TRY);

    const names = screen
      .getAllByRole('button')
      .map(({ props }) => String(props.accessibilityLabel));

    // Under the plans, and not a second time at the end of the page.
    expect(names.filter((name) => name === 'Restore purchases')).toHaveLength(
      1,
    );
    expect(names.indexOf('Restore purchases')).toBeLessThan(
      names.indexOf('Terms'),
    );

    await act(() => setStore('trialUsed'));
    await press('Restore purchases');

    expect(screen.getByText(WELCOME)).toBeTruthy();
  });

  it('restores a plan bought on another phone', async () => {
    await setStore('trialUsed');
    await openOffer();
    await press('Restore purchases');

    expect(screen.getByText(WELCOME)).toBeTruthy();
    expect(track).toHaveBeenCalledWith(
      'restore_finished',
      expect.objectContaining({ plan: 'year' }),
    );
  });

  it('says when there is nothing to restore, or no connection', async () => {
    await openOffer();
    await press('Restore purchases');

    expect(screen.getByText(/has no Oddquest\+ plan/u)).toBeTruthy();
    expect(track).toHaveBeenCalledWith(
      'restore_finished',
      expect.objectContaining({ plan: 'none' }),
    );

    restore.mockRejectedValueOnce(new Error('offline'));
    await press('Restore purchases');

    expect(screen.getByText(/We couldn’t reach/u)).toBeTruthy();
  });

  it('asks before the phone does when reminders are not on yet', async () => {
    const plan = jest.spyOn(services.reminders, 'plan');

    jest
      .spyOn(services.reminders, 'getPermission')
      .mockResolvedValueOnce('unasked')
      .mockResolvedValueOnce('unasked');
    await openOffer();

    expect(
      screen.getByText('We can remind you, once you turn on notifications.'),
    ).toBeTruthy();

    await press(TRY);

    expect(plan).not.toHaveBeenCalled();

    await press('Remind me');

    expect(plan).toHaveBeenCalledWith('trial', [
      expect.objectContaining({ id: 'trial' }),
    ]);
    expect(
      screen.getByText(
        /^We’ll remind you two days before.*cancel in iPhone Settings at least 24 hours before/u,
      ),
    ).toBeTruthy();
  });

  it('sees notifications that were allowed in the phone’s settings', async () => {
    const listeners = jest.spyOn(AppState, 'addEventListener');
    const permission = jest.spyOn(services.reminders, 'getPermission');

    permission.mockResolvedValue('denied');
    await openOffer();
    await press(TRY);

    expect(screen.getByRole('button', { name: 'Open settings' })).toBeTruthy();

    permission.mockResolvedValue('granted');
    await act(() => {
      for (const [, listener] of listeners.mock.calls) listener('active');
    });
    // The app does this too when it comes to the front.
    await act(refreshReminders);
    await settle();

    expect(screen.getByText(/^We’ll remind you two days before/u)).toBeTruthy();
    expect(screen.queryByText(/is blocking notifications/u)).toBeNull();
  });
});
