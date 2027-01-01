import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { makeEntry } from '@/rules/testing';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { type Entry } from '@/types';
import { setTextSize } from '@/ui/testing';
import { NEW_PART_MS } from '@/ui/useNewPart';
import { MemoryScreen } from '../Memory';

const user = userEvent.setup({
  advanceTimers: (delay) => {
    jest.advanceTimersByTime(delay);
  },
});

const getEntry = () => useStretch.getState().entries.a;

const press = async (name: string) => {
  await user.press(screen.getByRole('button', { name }));
};

/** Until the screen reader is taken to a part that replaced another. */
const settle = () =>
  act(() => {
    jest.advanceTimersByTime(NEW_PART_MS);
  });

const open = async (changes: Partial<Entry>) => {
  useStretch.setState({
    drafts: {},
    entries: {
      a: makeEntry('2026-12-22', {
        challengeId: 'mindful-010',
        id: 'a',
        ...changes,
      }),
    },
  });

  return render(<MemoryScreen route={{ params: { entryId: 'a' } }} />);
};

describe('how a memory felt', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28', 12) });
    jest.clearAllMocks();
    setTextSize(1);
  });

  it('changes how the day felt, and goes on from the answer', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');

    await open({ longer: 1 });

    await press('Change how it felt');
    await settle();

    expect(focus).toHaveBeenCalledTimes(1);

    await user.press(screen.getByRole('radio', { name: /^5 of 5/u }));
    await settle();

    expect(getEntry().longer).toBe(5);
    expect(screen.getByLabelText('Mindful, Felt much longer')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(focus).toHaveBeenCalledTimes(2);
  });

  it('asks how the day felt when nobody said', async () => {
    await open({ longer: undefined });

    expect(
      screen.getByRole('header', { name: 'Did that day feel longer?' }),
    ).toBeTruthy();

    await user.press(screen.getByRole('radio', { name: /^4 of 5/u }));

    expect(getEntry().longer).toBe(4);
    expect(screen.getByLabelText('Mindful, Felt a bit longer')).toBeTruthy();
  });
});
