import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { setClockOffset } from '@/clock';
import { getDay } from '@/rules/days';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { formatDay } from '@/ui/formatDay';
import { openScreens, press, setStore, startOver } from '../testing';

const DAY = 24 * 60 * 60 * 1000;

const actions = () => useStretch.getState().actions;

const openTrial = () => openScreens([{ name: 'Tabs' }, { name: 'TrialGains' }]);

const getEnd = () =>
  formatDay(getDay(useStretch.getState().access?.subscription.endsAt ?? 0));

/** A day's challenge and an extra. */
const doBoth = (): void => {
  actions().finish(actions().openToday(true).id, {});
  actions().startExtra('mindful-001', true);

  const extra = Object.values(useStretch.getState().entries).find(
    ({ source }) => source === 'extra',
  );

  actions().finish(extra?.id ?? '', {});
};

describe('the trial so far', () => {
  beforeEach(async () => {
    await startOver();
    await setStore('trial');
    setClockOffset(DAY);
  });

  afterEach(() => {
    setClockOffset(0);
    jest.useRealTimers();
  });

  it('adds up what it gave', async () => {
    doBoth();
    await openTrial();

    expect(screen.getByLabelText('1 day')).toBeTruthy();
    expect(screen.getByLabelText('2 memories')).toBeTruthy();
    expect(screen.getByLabelText('1 extra')).toBeTruthy();
    expect(screen.queryByLabelText(/journey day/u)).toBeNull();
  });

  it('says when and how much it costs, and how to pay nothing', async () => {
    await openTrial();

    expect(
      screen.getByText(
        `Oddquest+ goes on by itself. On ${getEnd()}, you pay $39.99 for the year.`,
      ),
    ).toBeTruthy();
    expect(screen.getByText(/cancel at least 24 hours before/iu)).toBeTruthy();
  });

  it('claims nothing when nothing was done', async () => {
    await openTrial();

    expect(screen.queryByText(/so far/u)).toBeNull();
    expect(screen.getByText(/All of Oddquest\+ is open until/u)).toBeTruthy();
  });

  it('has no button that looks like agreeing to pay', async () => {
    const { getPath } = await openTrial();

    expect(screen.queryByRole('button', { name: /^Keep/u })).toBeNull();

    await press('Go back');

    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('is easy to cancel, and says what that changed', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    await openTrial();

    // The stand-in store cancels at once.
    await press('Manage subscription');

    const result = `It ends on ${getEnd()}. You won’t be charged.`;

    expect(screen.getByText(result)).toBeTruthy();
    expect(announce).toHaveBeenCalledWith(result);
    expect(screen.queryByText(/you pay/u)).toBeNull();
  });

  it('says where to cancel when the store’s page does not open', async () => {
    jest
      .spyOn(services.purchases, 'manage')
      .mockRejectedValueOnce(new Error('no'));
    await openTrial();
    await press('Manage subscription');

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/You can change or cancel it in/u)).toBeTruthy();
  });

  it('has nothing to say without a trial', async () => {
    await setStore('plus');

    const { getPath } = await openTrial();

    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('leads to what someone can still try', async () => {
    const { getPath } = await openTrial();

    await press('Extra challenges, Up to three a day, on top of today’s');

    expect(getPath()).toStrictEqual(['Tabs', 'TrialGains', 'Extras']);
  });
});
