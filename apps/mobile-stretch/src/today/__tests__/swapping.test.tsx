import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking } from 'react-native';
import { track } from '../../analytics';
import { getChallenge } from '../../challenges/library';
import { useStretch } from '../../store/store';
import { at } from '../../store/testing';
import { answer, setTextSize } from '../../ui/testing';
import { getSpoken, getTodayEntry, openApp, press, settle } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('../../analytics', () => ({
  startAnalytics: () => () => undefined,
  track: jest.fn(),
}));

const lose = async () => {
  await answer('Swap and delete it');
  await settle();
};

const NOW = at('2026-12-28', 9);

describe('today, swapping', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    setTextSize(1);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it('gives another challenge, then says what more swaps need', async () => {
    await openApp('day14');

    const { challengeId, id } = getTodayEntry();

    await press('Swap it for another');

    expect(getTodayEntry().id).not.toBe(id);
    expect(screen.getByLabelText(getSpoken(getTodayEntry()))).toBeTruthy();
    expect(track).toHaveBeenCalledWith(
      'challenge_swapped',
      expect.objectContaining({ challenge_id: challengeId }),
    );

    await press('Swap again with Stretch+');

    expect(getTodayEntry().status).toBe('active');
    expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();
  });

  it('allows three with Stretch+, then says so', async () => {
    await openApp('day14', { store: 'plus' });
    await press('Swap it for another');
    await press('Swap it for another');
    await press('Swap it for another');

    expect(screen.queryByRole('button', { name: /^Swap/u })).toBeNull();
    expect(screen.getByText('That was the last swap for today')).toBeTruthy();
  });

  it('can be undone until the next answer, and costs nothing then', async () => {
    await openApp('day14');

    const { id } = getTodayEntry();

    await press('Swap it for another');

    const other = getTodayEntry();

    await press('Undo');

    expect(getTodayEntry().id).toBe(id);
    expect(screen.getByLabelText(getSpoken(getTodayEntry()))).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();

    await press('Swap it for another');

    expect(getTodayEntry().id).toBe(other.id);

    await act(() => {
      useStretch.getState().actions.saveDraft(other.id, { longer: 4 });
    });

    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('tells a screen reader what came', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    await openApp('day14');
    await press('Swap it for another');

    expect(announce).toHaveBeenLastCalledWith(
      String(getChallenge(getTodayEntry().challengeId)?.text),
    );
  });

  it('asks before a note is lost', async () => {
    await openApp('day14');

    const { id } = getTodayEntry();

    await act(() => {
      useStretch.getState().actions.saveDraft(id, { note: 'Half a thought' });
    });
    await press('Swap it for another');

    expect(getTodayEntry().id).toBe(id);
    expect(useStretch.getState().drafts[id].note).toBe('Half a thought');

    await lose();

    expect(getTodayEntry().id).not.toBe(id);
  });
});
