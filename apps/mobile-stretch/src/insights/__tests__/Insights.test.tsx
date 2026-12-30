import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { selectDone } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { AllInsights } from '../AllInsights';
import { describeAll } from '../findings';
import { getInsights } from '../getInsights';
import { InsightsScreen } from '../Insights';
import { InsightsPreview } from '../InsightsPreview';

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

  it('shows every category, week, and month with Oddquest+', async () => {
    await runScenario('year');
    await render(<InsightsScreen />);

    expect(countCategories()).toBe(5);
    expect(screen.getByRole('header', { name: 'Week by week' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Month by month' })).toBeTruthy();
    expect(screen.getAllByLabelText(/, \d\.\d of 5/u).length).toBeGreaterThan(
      20,
    );
    expect(screen.queryByText('Oddquest+')).toBeNull();
  });

  it.each([
    ['day7', InsightsPreview],
    ['day7', AllInsights],
    ['day14', InsightsPreview],
    ['day14', AllInsights],
    ['day30', InsightsPreview],
    ['day30', AllInsights],
  ] as const)(
    'says the same first with and without Oddquest+, at %s',
    async (id, Shown) => {
      await runScenario(id);

      const today = '2026-12-28';
      const entries = selectDone(useStretch.getState());
      const insights = getInsights({ entries, today });
      const { detail, title } = describeAll(insights);

      await render(
        <Shown
          insights={insights}
          today={today}
        />,
      );

      expect(screen.getByText(title)).toBeTruthy();
      expect(screen.getByText(detail)).toBeTruthy();
    },
  );

  it('says so when a kind has too few answers', async () => {
    await runScenario('year');
    useStretch.setState((state) => {
      const social = Object.values(state.entries).filter(({ challengeId }) =>
        challengeId.startsWith('social'),
      );

      for (const entry of social.slice(1)) entry.longer = undefined;

      social[0].longer = 5;
    });
    await render(<InsightsScreen />);

    expect(
      screen.getByLabelText('Social, 5.0 of 5, 1 time, too few to compare'),
    ).toBeTruthy();
  });

  it('shows a free person two weeks and one finding of their own', async () => {
    await runScenario('day30');
    await render(<InsightsScreen />);

    expect(screen.getByText('Social days feel longest to you')).toBeTruthy();
    expect(screen.getByLabelText('This week, No answers')).toBeTruthy();
    expect(screen.getByLabelText(/^Last week, \d\.\d of 5/u)).toBeTruthy();
    expect(screen.getAllByLabelText(/ of 5, /u)).toHaveLength(1);

    await user.press(screen.getByRole('button', { name: 'See Oddquest+' }));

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
