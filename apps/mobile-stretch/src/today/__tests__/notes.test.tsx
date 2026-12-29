import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { App } from '../../App';
import { addDays } from '../../rules/days';
import { services } from '../../services';
import { useStretch } from '../../store/store';
import { at } from '../../store/testing';
import { runScenario } from '../../testing/scenarios';
import { setTextSize } from '../../ui/testing';
import { getTodayEntry, openApp, press, settle } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const NOW = at('2026-12-28', 9);

/** Leaves today and these days before it open. */
const miss = async (count: number) => {
  await runScenario('day14');
  useStretch.setState(({ entries }) => ({
    entries: Object.fromEntries(
      Object.entries(entries).filter(
        ([, { day }]) => day < addDays('2027-01-02', -count),
      ),
    ),
  }));
  jest.setSystemTime(at('2027-01-02', 9));
  await render(<App />);
  await settle();
};

const openTrial = async (days: number) => {
  await runScenario('day14', { store: 'trial' });
  jest.setSystemTime(at(addDays('2026-12-28', days), 9));
  await render(<App />);
  await settle();
};

describe('what today says before the challenge', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    setTextSize(1);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  describe('days in a row', () => {
    it('says before the challenge that a miss would end them', async () => {
      await openApp('day14');
      await screen.unmount();
      // Tuesday and Wednesday were rest days.
      await act(() => {
        useStretch.getState().actions.finish(getTodayEntry().id, { longer: 4 });
      });
      jest.setSystemTime(at('2026-12-31', 9));
      await render(<App />);
      await settle();

      expect(
        screen.getByText(
          /^A rest day would end your 13 days in a row\. Something small today keeps them going\.$/u,
        ),
      ).toBeTruthy();
    });

    it('says once that they ended, with what is kept', async () => {
      await miss(5);

      expect(screen.getByText(/^Your \d+ days in a row ended/u)).toBeTruthy();

      await screen.unmount();
      jest.setSystemTime(at('2027-01-03', 9));
      await render(<App />);
      await settle();

      expect(screen.queryByText(/^Your run of/u)).toBeNull();
    });
  });

  describe('the end of a trial', () => {
    it('says nothing three days before', async () => {
      await openTrial(11);

      expect(screen.queryByText(/^Your free trial ends/u)).toBeNull();
    });

    it('says when and how much from two days before, without a reminder', async () => {
      jest
        .spyOn(services.reminders, 'getPermission')
        .mockResolvedValue('denied');
      await openTrial(12);

      expect(
        screen.getByText('Your free trial ends Monday, January 11'),
      ).toBeTruthy();
      expect(
        screen.getByText(/^Then you pay \$39\.99 for the year\./u),
      ).toBeTruthy();
    });

    it('can be stopped there, and says so', async () => {
      await openTrial(12);
      await press('Manage subscription');

      expect(screen.getByText(/^You won’t be charged\./u)).toBeTruthy();
      expect(
        screen.queryByRole('button', { name: 'Manage subscription' }),
      ).toBeNull();
    });

    it('says where to go when the store’s page doesn’t open', async () => {
      jest
        .spyOn(services.purchases, 'manage')
        .mockRejectedValueOnce(new Error('No page'));
      await openTrial(12);
      await press('Manage subscription');

      expect(screen.getByRole('alert')).toBeTruthy();
    });
  });
});
