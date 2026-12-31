import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, Linking } from 'react-native';
import { App } from '../../App';
import { useStretch } from '../../store/store';
import { at } from '../../store/testing';
import { runScenario } from '../../testing/scenarios';
import { answer, setTextSize } from '../../ui/testing';
import { getTodayEntry, openApp, press, settle } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const lose = async () => {
  await answer('Delete it');
  await settle();
};

const NOW = at('2026-12-28', 9);
const front = jest.spyOn(AppState, 'addEventListener');

const passMidnight = async () => {
  jest.setSystemTime(at('2026-12-28', 23));
  await openApp('day14');

  const entry = getTodayEntry();

  return entry;
};

const openWithDraft = async () => {
  await runScenario('day14');

  const { actions } = useStretch.getState();
  const { id } = actions.openToday(false);

  actions.saveDraft(id, { note: 'Half a thought' });
  jest.setSystemTime(at('2026-12-30'));
  await render(<App />);
  await settle();

  return id;
};

describe('a new day', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    setTextSize(1);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  describe('midnight', () => {
    it('brings the new day and keeps the open one in reach', async () => {
      const old = await passMidnight();

      await settle(3_600_000);

      expect(getTodayEntry().id).not.toBe(old.id);
      expect(screen.getByText('Yesterday’s is still open')).toBeTruthy();

      await press('Finish it');
      await press('Done it');
      await press('Save this day');

      expect(useStretch.getState().entries[old.id]).toMatchObject({
        day: '2026-12-28',
        status: 'done',
      });

      await press('Show me today’s');

      expect(screen.queryByText('Yesterday’s is still open')).toBeNull();
      expect(screen.getByRole('button', { name: 'Done it' })).toBeTruthy();
    });

    it('keeps a note that is being written', async () => {
      const old = await passMidnight();

      await press('Done it');
      await fireEvent.changeText(
        screen.getByLabelText('Add a note, if you like'),
        'Snow on the pier',
      );
      await settle(3_600_000);

      expect(screen.getByDisplayValue('Snow on the pier')).toBeTruthy();

      await press('Save this day');

      expect(useStretch.getState().entries[old.id]).toMatchObject({
        day: '2026-12-28',
        note: 'Snow on the pier',
        status: 'done',
      });
    });

    it('saves yesterday’s for yesterday the next morning', async () => {
      const old = await passMidnight();

      await press('Done it');
      await screen.unmount();
      jest.setSystemTime(at('2026-12-29', 21));
      await render(<App />);
      await settle();
      await press('Finish it');
      await press('Save this day');

      expect(useStretch.getState().entries[old.id]).toMatchObject({
        day: '2026-12-28',
        status: 'done',
      });
    });

    it('lets go of yesterday’s for good, says so, and leaves today alone', async () => {
      const announce = jest.spyOn(
        AccessibilityInfo,
        'announceForAccessibility',
      );

      await passMidnight();
      await settle(3_600_000);
      await press('Let it go');
      await answer('Let it go');
      await settle();

      expect(screen.queryByText('Yesterday’s is still open')).toBeNull();
      expect(getTodayEntry().status).toBe('active');
      expect(announce).toHaveBeenCalledWith('Let go');

      await screen.unmount();
      await render(<App />);
      await settle();

      expect(screen.queryByText('Yesterday’s is still open')).toBeNull();
    });

    it('looks at the day again when the app comes back', async () => {
      await openApp('year');
      jest.setSystemTime(at('2026-12-30'));
      await act(() => {
        for (const [, listener] of front.mock.calls) listener('active');
      });
      await settle();

      expect(
        screen.getByRole('header', { name: 'Wednesday, December 30' }),
      ).toBeTruthy();
    });
  });

  describe('a draft from an earlier day', () => {
    it('can be finished, with its note', async () => {
      const id = await openWithDraft();

      expect(screen.getByText('A note from Monday, December 28')).toBeTruthy();

      await press('Finish it');

      expect(screen.getByDisplayValue('Half a thought')).toBeTruthy();
      expect(
        screen.getByRole('header', { name: 'Did that day feel longer?' }),
      ).toBeTruthy();

      await press('Save this day');

      expect(useStretch.getState().entries[id].note).toBe('Half a thought');
    });

    it('has other words without a note', async () => {
      await runScenario('day14');

      const { actions } = useStretch.getState();

      actions.saveDraft(actions.openToday(false).id, { longer: 4 });
      jest.setSystemTime(at('2026-12-30'));
      await render(<App />);
      await settle();

      expect(
        screen.getByText('Unfinished from Monday, December 28'),
      ).toBeTruthy();

      await press('Finish it');

      expect(
        screen.getByRole('radio', { checked: true, name: /^4 of 5/u }),
      ).toBeTruthy();
    });

    it('can be let go, after a question', async () => {
      const id = await openWithDraft();

      await press('Let it go');

      expect(useStretch.getState().drafts[id].note).toBe('Half a thought');

      await lose();

      expect(useStretch.getState().drafts).toStrictEqual({});
      expect(screen.queryByText(/^A note from/u)).toBeNull();
    });
  });
});
