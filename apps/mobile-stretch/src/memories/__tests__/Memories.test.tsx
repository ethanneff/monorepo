import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { act } from 'react';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { MemoriesScreen } from '../Memories';

const user = userEvent.setup({
  advanceTimers: (delay) => {
    jest.advanceTimersByTime(delay);
  },
});

const press = async (name: RegExp | string) => {
  await user.press(screen.getByRole('button', { name }));
};

/** Lets the list measure itself. */
const open = async () => {
  await render(<MemoriesScreen />);
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
};

describe('memories', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28', 12) });
    jest.clearAllMocks();
    setTextSize(1);
    useStretch.getState().actions.removeAll();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('says what will be here before the first challenge', async () => {
    await open();
    await press('Go to today');

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Tabs', {
      screen: 'Today',
    });
    expect(screen.queryByText('Search')).toBeNull();
  });

  it('opens a memory from its week', async () => {
    await runScenario('day2');
    await open();

    expect(screen.getByRole('header', { name: 'Last week' })).toBeTruthy();

    await press(/^Sunday, December 27\./u);

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Memory', {
      entryId: 'made-up-0',
    });
  });

  it('leads to a week that is waiting, and later still from its title', async () => {
    await runScenario('day7');
    await open();
    await press(/^How fast did last week go by\?/u);

    expect(fakeNavigation.navigate).toHaveBeenLastCalledWith('Recap', {
      week: '2026-12-21',
    });

    await act(async () => {
      useStretch.getState().actions.showRecap('2026-12-21');
      await jest.advanceTimersByTimeAsync(0);
    });

    expect(screen.queryByText('How fast did last week go by?')).toBeNull();

    await press('Look back, last week');

    expect(fakeNavigation.navigate).toHaveBeenLastCalledWith('Recap', {
      week: '2026-12-21',
    });
  });

  it('says how many older memories are kept, and opens the offer', async () => {
    await runScenario('missedWeek');
    jest.setSystemTime(at('2027-03-01', 12));
    await open();
    await press(/^10 older memories are kept safe/u);

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Offer', {
      feature: 'memories',
      trigger: 'feature',
    });
  });

  it('opens search with Oddquest+, and the offer without', async () => {
    await runScenario('day2', { store: 'free' });
    await open();
    await press(/^Search your memories/u);

    expect(fakeNavigation.navigate).toHaveBeenLastCalledWith('Offer', {
      feature: 'search',
      trigger: 'feature',
    });

    await act(async () => {
      await runScenario('plus');
    });
    await press(/^Search your memories/u);

    expect(fakeNavigation.navigate).toHaveBeenLastCalledWith('Search');
  });
});
