import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { addDays } from '@shared/time';
import { act, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { isBlockOffered } from '@/rules/ramp';
import { countTrial } from '@/rules/trial';
import { services } from '@/services';
import { useDay } from '@/store/store';
import { openApp, press, type } from '@/testing/app';
import { standIn } from '@/testing/standInStore';
import { finishOn, MONDAY, startOver } from '@/testing/time';
import { refreshPlus } from '../access';

jest.mock('../../services', () => {
  const { createServices } =
    jest.requireActual<typeof import('@shared/services')>('@shared/services');
  const store = jest.requireActual<typeof import('@/testing/standInStore')>(
    '@/testing/standInStore',
  );

  return {
    hasStore: true,
    services: createServices({ purchases: store.standIn }),
  };
});

const get = () => useDay.getState();

const openNext = async (): Promise<void> => {
  finishOn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  get().actions.finishReview(MONDAY);
  get().actions.finishReview(addDays(MONDAY, 7));
  await openApp();
  await press(/Ready for one more block/u);
};

describe('plus', () => {
  beforeEach(async () => {
    standIn.set('free');
    startOver();
    await refreshPlus();
  });

  it('comes up when a second block starts, and not before', async () => {
    await openNext();
    await press(/^Night bathroom/u);

    expect(screen.queryByText('Add Night bathroom')).toBeNull();

    await press('Start with 2 steps');

    expect(screen.getByText('Add Night bathroom')).toBeOnTheScreen();

    await press('Stay free with Morning');

    expect(Object.keys(get().blocks)).toStrictEqual(['morning']);
  });

  it('says the whole price, and opens the block once it is bought', async () => {
    await openNext();
    await press(/^Night bathroom/u);
    await press('Start with 2 steps');

    await expect(
      screen.findByRole('radio', {
        name: 'Yearly, $39.99. First month free, then $39.99 every year until you cancel',
      }),
    ).resolves.toBeChecked();

    await press('Start my free month');

    expect(screen.queryByText('Add Night bathroom')).toBeNull();

    await press('Start with 2 steps');

    expect(Object.keys(get().blocks)).toContain('night');
  });

  it('keeps what was typed for an own block', async () => {
    await openNext();
    await press('Make my own block');
    await type('Name', 'Guitar');
    await type('First step', 'One song');
    await press('Start this block');
    await press('Stay free with Morning');

    expect(screen.getByLabelText('Name')).toHaveDisplayValue('Guitar');
  });

  it('works offline with what the store said last', async () => {
    standIn.set('plus');
    await refreshPlus();
    standIn.set('offline');
    await refreshPlus();

    expect(get().plus?.subscription.isActive).toBe(true);
  });

  it('asks which block goes on after it ended, and keeps all days', async () => {
    finishOn([0]);
    get().actions.addLibraryBlock('night');
    standIn.set('ended');
    await refreshPlus();
    await openApp();

    expect(screen.getByText('Plus has ended')).toBeOnTheScreen();

    await press('Go on with Morning');

    expect(get().blocks.night.state).toBe('paused');
    expect(screen.queryByText('Plus has ended')).toBeNull();
  });

  it('says so when the store finds nothing to restore, or fails', async () => {
    await openApp();
    await press(/^You/u);
    await press(/^Free/u);
    await press('Restore a purchase');

    await expect(
      screen.findByText(/found no earlier purchase/u),
    ).resolves.toBeOnTheScreen();

    jest
      .spyOn(services.purchases, 'purchase')
      .mockRejectedValueOnce(new Error('no'));
    await press('Start my free month');

    await expect(
      screen.findByText(/could not finish this/u),
    ).resolves.toBeOnTheScreen();
  });

  it('opens by itself when a payment is approved later', async () => {
    const { start } = jest.requireActual<typeof import('@/start')>('@/start');
    const stop = start();

    await act(async () => {
      standIn.set('lifetime');
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(get().plus?.subscription).toMatchObject({ isActive: true });

    stop();

    expect(get().plus?.subscription.endsAt).toBeUndefined();
  });

  it('says from the start that one block is free', async () => {
    await openApp();
    await press('I did all of them');
    await press('Finish Morning');
    await press('Enjoy your day');

    expect(
      screen.getByText(/One block is free, more come with Plus/u),
    ).toBeOnTheScreen();
  });

  it('rests the offer for a week after someone stays free', async () => {
    await openNext();
    await press(/^Night bathroom/u);
    await press('Start with 2 steps');
    await press('Stay free with Morning');

    expect(isBlockOffered(get(), addDays(MONDAY, 10))).toBe(false);
    expect(isBlockOffered(get(), addDays(MONDAY, 16))).toBe(true);
  });

  it('can be used at once by someone who buys it early', async () => {
    standIn.set('plus');
    await refreshPlus();
    await openApp();
    await press(/^My day/u);
    await press('See all ready-made blocks');
    await press(/^Wind-down/u);
    await press('Start it now anyway');

    expect(Object.keys(get().blocks)).toContain('wind-down');
  });

  it('is asked for when a paused block starts again', async () => {
    get().actions.addLibraryBlock('night');
    get().actions.pauseBlock('night', true);
    await openApp();
    await press(/^My day/u);
    await press(/^Night bathroom/u);
    await press('Start it again');

    expect(screen.getByText('Open your whole day')).toBeOnTheScreen();
    expect(get().blocks.night.state).toBe('paused');
  });

  it('asks the phone for reminders once a free time starts, and not for a month', async () => {
    const ask = jest.spyOn(services.reminders, 'plan');

    await openApp();
    await press(/^You/u);
    await press(/^Free/u);
    await press(/^Monthly/u, 'radio');
    await press('Get Plus for $9.99');

    expect(ask).not.toHaveBeenCalled();
    expect(get().plus?.subscription.isTrial).toBe(false);
  });

  it('says that it goes on when someone deletes everything', async () => {
    standIn.set('plus');
    await refreshPlus();
    await openApp();
    await press(/^You/u);
    await press('Delete everything');

    expect(screen.getByText('Plus goes on')).toBeOnTheScreen();
  });

  it('counts only what Plus opened in the free month', async () => {
    finishOn([0]);
    standIn.set('trial');
    await refreshPlus();
    get().actions.addLibraryBlock('night');
    finishOn([1, 2]);
    finishOn([1, 2], 'night');

    expect(countTrial(get())).toBe(2);
  });

  it('asks the store again when the app comes back', () => {
    const ask = jest.spyOn(services.purchases, 'getSubscription');
    const listen = jest.spyOn(AppState, 'addEventListener');
    const { start } = jest.requireActual<typeof import('@/start')>('@/start');

    start();
    ask.mockClear();
    listen.mock.calls[0][1]('active');

    expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe('the reminder before a free month is paid', () => {
  it('is planned by buying alone', async () => {
    const plan = jest
      .spyOn(services.reminders, 'plan')
      .mockResolvedValue('granted');

    jest
      .spyOn(services.reminders, 'getPermission')
      .mockResolvedValue('granted');
    standIn.set('free');
    startOver();
    await refreshPlus();
    await openApp();
    await press(/^You/u);
    await press(/^Free/u);
    await press('Start my free month');

    expect(plan).toHaveBeenCalledWith('trial:', [
      expect.objectContaining({ id: 'trial:end' }),
    ]);
  });
});
