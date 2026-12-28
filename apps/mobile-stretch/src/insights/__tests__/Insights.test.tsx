import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { InsightsScreen } from '../Insights';

const user = userEvent.setup({
  advanceTimers: (delay) => {
    jest.advanceTimersByTime(delay);
  },
});

const categories = [
  'Adventurous',
  'Creative',
  'Mindful',
  'Reflective',
  'Social',
];

const countCategories = () =>
  categories.filter((title) => screen.queryByText(title) !== null).length;

describe('insights', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28', 12) });
    jest.clearAllMocks();
    setTextSize(1);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows every category, week, and month with Stretch+', async () => {
    await runScenario('year');
    await render(<InsightsScreen />);

    expect(countCategories()).toBe(5);
    expect(screen.getByRole('header', { name: 'Week by week' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Month by month' })).toBeTruthy();
    expect(screen.getAllByLabelText(/, \d\.\d of 5/u).length).toBeGreaterThan(
      20,
    );
    expect(screen.queryByText('Stretch+')).toBeNull();
  });

  it('shows a free person two weeks and one finding of their own', async () => {
    await runScenario('day30');
    await render(<InsightsScreen />);

    expect(
      screen.getByText('Your reflective days feel a little longer'),
    ).toBeTruthy();
    expect(screen.getByLabelText('This week, No answers')).toBeTruthy();
    expect(screen.getByLabelText(/^Last week, \d\.\d of 5/u)).toBeTruthy();
    expect(screen.getAllByLabelText(/ of 5, /u)).toHaveLength(1);

    await user.press(screen.getByRole('button', { name: 'See Stretch+' }));

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Offer', {
      feature: 'insights',
      trigger: 'feature',
    });
  });

  it('says how to begin before there is an answer', async () => {
    useStretch.getState().actions.removeAll();
    await render(<InsightsScreen />);

    expect(
      screen.getByText('Your insights start with one answer'),
    ).toBeTruthy();
  });
});
