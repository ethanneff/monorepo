import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { hide } from 'expo-splash-screen';
import { AppState, Linking } from 'react-native';
import { App } from '@/App';
import { at } from '@/store/testing';
import { runScenario } from '@/testing/scenarios';
import { openApp, press, settle } from '@/today/testing';
import { forgetUpdate, useUpdate } from '../update';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const front = jest.spyOn(AppState, 'addEventListener');
const NOTE = 'A new version of Oddquest is ready';
const PAGE = 'Time to update Oddquest';

const comeBack = async () => {
  await settle(3000);
  await act(async () => {
    for (const [, listener] of front.mock.calls) {
      listener('active');
    }

    await Promise.resolve();
  });
  await settle();
};

describe('what an update shows', () => {
  beforeEach(() => {
    // A Monday, when last week's recap is ready.
    jest.useFakeTimers({ now: at('2026-12-28') });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    forgetUpdate();
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it('shows nothing while this version is new enough', async () => {
    await openApp('day14');

    expect(screen.queryByText(NOTE)).toBeNull();
    expect(screen.queryByText(PAGE)).toBeNull();
  });

  describe('when it is optional', () => {
    beforeEach(async () => {
      await runScenario('updateOptional');
    });

    it('suggests it on Today, and opens the store', async () => {
      const link = jest.spyOn(Linking, 'openURL').mockResolvedValue();

      await openApp('day14');
      await press('Update');

      expect(link).toHaveBeenCalledWith('https://apps.apple.com/us/app/id1');
    });

    it('waits while the week’s recap is there', async () => {
      await openApp('day7');

      expect(screen.getByText('Your week is ready')).toBeTruthy();
      expect(screen.queryByText(NOTE)).toBeNull();
    });

    it('goes away with "Not now", until there is a newer one', async () => {
      await openApp('day14');
      await press('Not now');

      expect(screen.queryByText(NOTE)).toBeNull();

      await act(() => {
        useUpdate.setState({
          update: {
            latest: '99.1.0',
            status: 'optional',
            storeUrl: 'https://apps.apple.com/us/app/id1',
          },
        });
      });

      expect(screen.getByText(NOTE)).toBeTruthy();
    });
  });

  describe('when it is required', () => {
    it('takes the place of the app from the first moment', async () => {
      await runScenario('day14');
      await runScenario('updateRequired');
      await render(<App />);

      expect(screen.getByText(PAGE)).toBeTruthy();
      expect(screen.queryByText('Today')).toBeNull();
      expect(hide).toHaveBeenCalledTimes(1);
    });

    it('says how to get there when the store does not open', async () => {
      jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('No app'));
      await runScenario('updateRequired');
      await render(<App />);
      await press('Open the App Store');

      expect(screen.getByText(/search for Oddquest/u)).toBeTruthy();
    });

    it('opens the app again once the server allows it', async () => {
      await openApp('day14');
      await act(async () => {
        await runScenario('updateRequired');
      });

      expect(screen.getByText(PAGE)).toBeTruthy();

      await comeBack();

      expect(screen.queryByText(PAGE)).toBeNull();
      expect(screen.getAllByText('Today')).not.toHaveLength(0);
    });
  });
});
