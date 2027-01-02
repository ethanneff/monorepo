import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { sendCode, signIn, tryToSync } from '@/data/account';
import { useDay } from '@/store/store';
import { openApp, press, type } from '@/testing/app';
import { MONDAY, startOver, travel } from '@/testing/time';

jest.mock('../../data/client', () => ({ supabase: {} }));
jest.mock('../../data/account', () => ({
  sendCode: jest.fn(() => Promise.resolve()),
  signIn: jest.fn(),
  tryToSync: jest.fn(() => Promise.resolve('done')),
}));

const enter = async (): Promise<void> => {
  await openApp();
  await press('I already have an account');
  await type('Email', 'ann@example.com');
  await press('Email me a code');
  // The sixth digit signs in by itself.
  await type('Code from the email', '123456');
};

describe('signing in on a new phone', () => {
  beforeEach(() => {
    jest.mocked(signIn).mockReset();
    useDay.getState().actions.forget();
    travel(MONDAY);
  });

  it('never offers a new start while the backup has not loaded', async () => {
    jest.mocked(signIn).mockResolvedValue('waiting');
    await enter();

    await expect(
      screen.findByText('Your days aren’t here yet'),
    ).resolves.toBeVisible();
    expect(screen.queryByText('A good day starts small')).toBeNull();
    expect(sendCode).toHaveBeenCalledWith('ann@example.com');
  });

  it('opens the days once they arrive', async () => {
    jest.mocked(signIn).mockResolvedValue('waiting');
    await enter();
    jest.mocked(tryToSync).mockImplementation(() => {
      startOver();

      return Promise.resolve('done');
    });
    await press('Try again');

    await expect(screen.findByText('Sunny is thirsty')).resolves.toBeVisible();
  });

  it('offers a new start for an account that is empty', async () => {
    jest.mocked(signIn).mockResolvedValue('done');
    await enter();
    await press('Meet your new friend');

    await expect(
      screen.findByLabelText('Your friend’s name'),
    ).resolves.toBeVisible();
  });

  it('says what is wrong with a code', async () => {
    jest
      .mocked(signIn)
      .mockRejectedValue(
        Object.assign(new Error('no'), { code: 'otp_expired', status: 403 }),
      );
    await enter();

    await expect(
      screen.findByText(
        'This code is wrong or too old. Check it, or ask for a new one.',
      ),
    ).resolves.toBeVisible();
    expect(signIn).toHaveBeenCalledTimes(1);
  });
});
