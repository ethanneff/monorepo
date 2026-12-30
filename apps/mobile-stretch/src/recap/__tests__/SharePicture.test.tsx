import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { challenges } from '@/challenges/library';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { RecapScreen } from '../Recap';

const done = {
  easier: { text: '' },
  id: '',
  text: '',
  ...challenges.find(({ easier }) => easier !== undefined),
};

const open = () =>
  render(
    <RecapScreen route={{ params: { step: 'share', week: '2026-12-21' } }} />,
  );

describe('the picture of a week', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ now: at('2026-12-28', 12) });
    setTextSize(1);
    await runScenario('day7');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('says that Oddquest is an app, and where to get it', async () => {
    await open();

    expect(
      screen.getAllByText(/^An app for one small new thing a day/u),
    ).not.toHaveLength(0);
    expect(
      screen.getAllByText('Get it at eneff.com/oddquest'),
    ).not.toHaveLength(0);
  });

  it('shows the version that was done', async () => {
    useStretch.setState((state) => {
      for (const entry of Object.values(state.entries)) {
        Object.assign(entry, { challengeId: done.id, easier: true });
      }
    });
    await open();

    expect(screen.getAllByText(done.easier.text)).not.toHaveLength(0);
    expect(screen.queryByText(done.text)).toBeNull();
  });
});
