import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { cleanup, screen } from '@testing-library/react-native';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { setTextSize } from '@/ui/testing';
import { goBack, openOnboarding, press } from '../testing/tools';

const { reminders } = services;

const getReminder = () => useStretch.getState().reminder;
const hasOffer = () =>
  screen.queryByText('Offer {"trigger":"onboarding"}') !== null;

describe('the reminder step', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.spyOn(reminders, 'getPermission').mockResolvedValue('unasked');
    jest.spyOn(reminders, 'plan');
    jest.spyOn(reminders, 'setOnce').mockResolvedValue('granted');
    setTextSize(1);
    useStretch.getState().actions.removeAll();
    await openOnboarding('reminder');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('asks the phone only after the tap', async () => {
    expect(reminders.setOnce).not.toHaveBeenCalled();

    await press('Remind me at 9:00 AM');

    expect(reminders.setOnce).toHaveBeenCalledTimes(1);
    expect(jest.mocked(reminders.plan).mock.calls.at(-2)?.[1]).toHaveLength(14);
    expect(getReminder()).toStrictEqual({ hour: 9, minute: 0 });
    expect(hasOffer()).toBe(true);
  });

  it.each(['2026-12-28', '2026-12-29', '2026-12-30'])(
    'never shows a note about yesterday, on %s',
    async (day) => {
      const { actions } = useStretch.getState();

      await cleanup();
      jest.setSystemTime(at(day, 10));
      actions.finish(actions.startFirst('creative-001').id, { longer: 4 });
      await openOnboarding('reminder');

      expect(screen.getByLabelText(/^It looks like this: /u)).toBeTruthy();
      expect(screen.queryByLabelText(/yesterday/iu)).toBeNull();
      expect(screen.queryByText('Add one next to it')).toBeNull();
    },
  );

  it('moves by half an hour', async () => {
    await press('Half an hour later');

    expect(screen.getByText('9:30 AM')).toBeTruthy();

    await press('Half an hour earlier');

    expect(screen.getByText('9:00 AM')).toBeTruthy();
  });

  it('goes round past midnight', async () => {
    await cleanup();
    useStretch.getState().actions.setReminder({ hour: 0, minute: 0 });
    await openOnboarding('reminder');
    await press('Half an hour earlier');
    await press('Remind me at 11:30 PM');

    expect(getReminder()).toStrictEqual({ hour: 23, minute: 30 });
  });

  it('reaches the offer after a no to notifications', async () => {
    jest.mocked(reminders.setOnce).mockResolvedValue('denied');
    await press('Remind me at 9:00 AM');

    expect(hasOffer()).toBe(true);
  });

  it('says so when the phone allows it but does not take it, and lets go on', async () => {
    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest.mocked(reminders.setOnce).mockRejectedValue(new Error('Refused'));
    await press('Remind me at 9:00 AM');

    expect(hasOffer()).toBe(false);
    expect(
      screen.getByText(
        'Your phone didn’t take the reminder. You can try again, or go on and turn it on later in You.',
      ),
    ).toBeTruthy();

    await press('Try again');

    expect(screen.getByText(/^That didn’t work, after 2 tries/u)).toBeTruthy();

    await press('Continue');

    expect(hasOffer()).toBe(true);
    expect(getReminder()).toStrictEqual({ hour: 9, minute: 0 });
  });

  it('keeps a time that is picked after the phone refused', async () => {
    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest.mocked(reminders.setOnce).mockRejectedValue(new Error('Refused'));
    await press('Remind me at 9:00 AM');
    await press('Half an hour later');
    await press('Continue');

    expect(getReminder()).toStrictEqual({ hour: 9, minute: 30 });
  });

  it('moves on when another try works', async () => {
    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest.mocked(reminders.setOnce).mockRejectedValueOnce(new Error('Refused'));
    await press('Remind me at 9:00 AM');
    await press('Try again');

    expect(hasOffer()).toBe(true);
  });

  it('says so when the phone already blocks notifications', async () => {
    jest.mocked(reminders.getPermission).mockResolvedValue('denied');
    await openOnboarding('reminder');
    await press('Remind me at 9:00 AM');

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(reminders.setOnce).not.toHaveBeenCalled();
    expect(hasOffer()).toBe(false);

    await press('Continue');

    expect(hasOffer()).toBe(true);
  });

  it('keeps a picked time when someone goes back or the app closes', async () => {
    await press('Half an hour later');
    await goBack();
    await openOnboarding('reminder');

    expect(getReminder()).toBeUndefined();

    await press('Remind me at 9:30 AM');

    expect(getReminder()).toStrictEqual({ hour: 9, minute: 30 });
  });

  it('keeps the time of someone who says not now, for later', async () => {
    await press('Half an hour later');
    await press('Not now');

    expect(useStretch.getState().reminderDraft).toStrictEqual({
      hour: 9,
      minute: 30,
    });
  });

  it('plans nothing for someone who wants no reminders', async () => {
    await press('Not now');

    expect(hasOffer()).toBe(true);
    expect(getReminder()).toBeUndefined();
    expect(reminders.setOnce).not.toHaveBeenCalled();
  });
});
