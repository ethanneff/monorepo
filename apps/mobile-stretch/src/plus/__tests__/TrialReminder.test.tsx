import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { refreshReminders } from '@/reminders';
import { services } from '@/services';
import { openOffer, press, startOver } from '../testing';

const TRY = 'Try 14 days free';

describe('the reminder that a trial ends', () => {
  beforeEach(startOver);

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('is promised only once the phone took it', async () => {
    const plan = jest.spyOn(services.reminders, 'plan');

    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest
      .spyOn(services.reminders, 'getPermission')
      .mockResolvedValue('granted');
    plan.mockRejectedValue(new Error('Refused'));
    await refreshReminders();
    await openOffer();

    expect(
      screen.queryByText('We remind you that the trial is ending.'),
    ).toBeNull();

    await press(TRY);

    expect(screen.queryByText(/We’ll remind you two days before/u)).toBeNull();
    expect(
      screen.getByText(
        /we may not be able to remind you\. Your trial ends \S+/u,
      ),
    ).toBeTruthy();

    await press('Try again');

    expect(
      screen.getByText(/^That didn’t work\..*Your trial ends \S+/u),
    ).toBeTruthy();

    plan.mockResolvedValue('granted');
    await press('Try again');

    expect(screen.getByText(/^We’ll remind you two days before/u)).toBeTruthy();
  });
});
