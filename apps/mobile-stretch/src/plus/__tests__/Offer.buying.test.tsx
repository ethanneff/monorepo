import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { getAccess } from '@/access';
import { services } from '@/services';
import { standIn } from '@/testing/purchases';
import { openOffer, press, setStore, settle, startOver } from '../testing';

const track = jest.spyOn(services.analytics, 'track');
const purchase = jest.spyOn(services.purchases, 'purchase');
const restore = jest.spyOn(services.purchases, 'restore');

const TRY = 'Try 14 days free';
const WELCOME = 'Welcome to Stretch+';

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

    standIn.set('trial');
    await press('Check again');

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

    expect(screen.getByText(/has no Stretch\+ plan/u)).toBeTruthy();
    expect(track).toHaveBeenCalledWith(
      'restore_finished',
      expect.objectContaining({ plan: 'none' }),
    );

    restore.mockRejectedValueOnce(new Error('offline'));
    await press('Restore purchases');

    expect(screen.getByText(/We couldn’t reach/u)).toBeTruthy();
  });

  it('asks before the phone does when reminders are not on yet', async () => {
    const plan = jest.spyOn(services.reminders, 'setOnce');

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

    expect(plan).toHaveBeenCalledWith(expect.objectContaining({ id: 'trial' }));
    expect(
      screen.getByText(
        /^We’ll remind you two days before.*cancel in Settings at least 24 hours before/u,
      ),
    ).toBeTruthy();
  });
});
