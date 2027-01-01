import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  act,
  fireEvent,
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';
import { at } from '@/store/testing';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { SearchScreen } from '../Search';

const user = userEvent.setup({
  advanceTimers: (delay) => {
    jest.advanceTimersByTime(delay);
  },
});

const type = async (text: string) => {
  await fireEvent.changeText(screen.getByLabelText('Search'), text);
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
};

describe('search', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28', 12) });
    jest.clearAllMocks();
    setTextSize(1);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('finds a memory by a word of its note, however old', async () => {
    await runScenario('year');
    await render(<SearchScreen />);
    await type('toast');

    expect(screen.getByText('2 memories')).toBeTruthy();

    await user.press(screen.getByRole('button', { name: /asking for toast/u }));

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Memory', {
      entryId: 'made-up-0',
    });
  });

  it('says when nothing matches', async () => {
    await runScenario('year');
    await render(<SearchScreen />);
    await type('zeppelin');

    expect(screen.getByText('Nothing with “zeppelin”')).toBeTruthy();
  });

  it('is part of Oddquest+', async () => {
    await runScenario('day2');
    await render(<SearchScreen />);

    expect(screen.queryByLabelText('Search')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'See Oddquest+' }));

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Offer', {
      feature: 'search',
      trigger: 'feature',
    });
  });
});
