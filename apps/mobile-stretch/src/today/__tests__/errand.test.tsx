import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { App } from '@/App';
import { ERRAND_DAYS } from '@/challenges/pickErrand';
import { getDay } from '@/rules/days';
import { selectErrand } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { answer, pressAndGo, setTextSize } from '@/ui/testing';
import { getErrandOffer } from '../getErrand';
import { getTodayEntry, openApp, press, settle } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('../../challenges/pickErrand', () => {
  const { getChallenge } = jest.requireActual<
    typeof import('../../challenges/library')
  >('../../challenges/library');

  return { ERRAND_DAYS: 7, pickErrand: () => getChallenge('creative-043') };
});

const TITLE = 'For your next errand';
const today = '2026-12-28';

/** The day after a special one, so Today has room for more. */
const openOrdinary = async () => {
  jest.setSystemTime(at('2026-12-27'));
  await openApp('day14');
  await screen.unmount();
  jest.setSystemTime(at(today));
  await openAgain();
};

const openAgain = async () => {
  await render(<App />);
  await settle();
};

const getKept = () => selectErrand(useStretch.getState(), getDay(Date.now()));

describe('a challenge for the next errand', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    setTextSize(1);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it('is offered beside the day’s own one, and costs no swap', async () => {
    await openOrdinary();

    const { id } = getTodayEntry();

    expect(screen.getByText(TITLE)).toBeTruthy();

    await press('Keep it for a week');

    expect(getKept()?.challengeId).toBe('creative-043');
    expect(getTodayEntry().id).toBe(id);
    expect(screen.getByText('Open until Sunday')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Swap it for another' }),
    ).toBeTruthy();
  });

  it('is done days later, as a memory of that day', async () => {
    await openOrdinary();
    await press('Keep it for a week');

    const kept = getKept();

    await screen.unmount();
    jest.setSystemTime(at('2026-12-31'));
    await openAgain();
    await press('I did this one');

    expect(
      screen.getByRole('header', { name: 'Did today feel longer?' }),
    ).toBeTruthy();

    await press('Save this day');

    expect(Object.values(useStretch.getState().entries)).toContainEqual(
      expect.objectContaining({
        day: '2026-12-31',
        id: kept?.id,
        status: 'done',
      }),
    );

    await press('Show me today’s');

    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it('can be let go, and does not come back that day', async () => {
    await openOrdinary();
    await press('Keep it for a week');

    // Yesterday's challenge is still open above it.
    const [, last] = screen.getAllByRole('button', { name: 'Let it go' });

    await pressAndGo(last);

    expect(screen.getByText('Let this one go?')).toBeTruthy();

    await answer('Let it go');
    await settle();

    expect(getKept()).toBeUndefined();
    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it('leaves a special day alone', async () => {
    await openApp('day14');

    expect(screen.getByRole('header', { name: 'Two weeks in' })).toBeTruthy();
    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it('is not offered while one is kept', () => {
    const { actions } = useStretch.getState();

    actions.removeAll();

    expect(getErrandOffer(useStretch.getState(), today)?.id).toBe(
      'creative-043',
    );

    actions.takeErrand('creative-043');

    expect(getErrandOffer(useStretch.getState(), today)).toBeUndefined();
    expect(ERRAND_DAYS).toBe(7);
  });
});
