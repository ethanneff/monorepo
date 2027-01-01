import { jest } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { App } from '@/App';
import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { runScenario } from '@/testing/scenarios';
import { type ScenarioName, type ScenarioOptions } from '@/testing/types';
import { type Entry } from '@/types';
import { pressAndGo } from '@/ui/testing';

/** Lets promises, timers, and the reveal finish. Needs fake timers. */
export const settle = async (milliseconds = 2000): Promise<void> => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(milliseconds);
  });
};

export const openApp = async (
  name: ScenarioName,
  options?: ScenarioOptions,
): Promise<void> => {
  await runScenario(name, options);
  await render(<App />);
  await settle();
};

export const press = async (name: RegExp | string): Promise<void> => {
  await pressAndGo(screen.getByRole('button', { name }));
  await settle();
};

export const getTodayEntry = (): Entry => {
  const entry = selectToday(useStretch.getState(), getDay(now()));

  if (!entry) {
    throw new Error('Today has no challenge');
  }

  return entry;
};

/** The start of a challenge's text, as its card says it. */
export const getSpoken = ({ challengeId }: Entry): RegExp => {
  const text = getChallenge(challengeId)?.text ?? 'missing';

  // A text can hold signs with a meaning here, such as "under $5".
  const start = text
    .slice(0, 24)
    .replaceAll(/[$()*+.?[\\\]^{|}]/gu, String.raw`\$&`);

  return new RegExp(`^${start}`, 'u');
};
