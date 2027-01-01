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
  renderHook,
  screen,
} from '@testing-library/react-native';
import { Fragment, useCallback } from 'react';
import { AccessibilityInfo } from 'react-native';
import { ActionButton } from '../ActionButton';
import { Notice } from '../Notice';
import { setTextSize } from '../testing';
import { AGAIN_MS, usePageProblem } from '../usePageProblem';

const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
const TEXT = 'That didn’t save.';

/** Every try fails at once. */
const Failing = () => {
  const { clearProblem, hasProblem, problem, showProblem } = usePageProblem();

  const handlePress = useCallback(() => {
    clearProblem();
    showProblem(TEXT);
  }, [clearProblem, showProblem]);

  return (
    <Fragment>
      <ActionButton
        onPress={handlePress}
        title={hasProblem ? 'Try again' : 'Save'}
      />
      {problem ? (
        <Notice
          text={problem}
          tone="error"
        />
      ) : null}
    </Fragment>
  );
};

const press = (name: string) =>
  fireEvent.press(screen.getByRole('button', { name }));

const wait = (time: number) =>
  act(() => {
    jest.advanceTimersByTime(time);
  });

describe('a problem that comes back', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    announce.mockClear();
    setTextSize(1);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows at once the first time', async () => {
    await render(<Failing />);
    await press('Save');

    expect(screen.getByText(TEXT)).toBeTruthy();
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('goes away for a moment on each try, and is read out again', async () => {
    await render(<Failing />);
    await press('Save');
    await press('Try again');

    expect(screen.queryByText(TEXT)).toBeNull();
    // The button someone is on keeps its name.
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();

    await wait(AGAIN_MS);

    expect(screen.getByText(TEXT)).toBeTruthy();
    expect(announce).toHaveBeenCalledTimes(2);

    await press('Try again');
    await wait(AGAIN_MS);

    expect(announce).toHaveBeenCalledTimes(3);
  });

  it('shows at once after a try that took a while', async () => {
    const { result } = await renderHook(() => usePageProblem());

    await act(() => {
      result.current.showProblem(TEXT);
    });
    await act(() => {
      result.current.clearProblem();
    });
    await wait(AGAIN_MS);
    await act(() => {
      result.current.showProblem(TEXT);
    });

    expect(result.current.problem).toBe(TEXT);
  });

  it('stays away once it is cleared', async () => {
    const { result } = await renderHook(() => usePageProblem());

    await act(() => {
      result.current.showProblem(TEXT);
    });
    await act(() => {
      result.current.showProblem(TEXT);
      result.current.clearProblem();
    });
    await wait(AGAIN_MS);

    expect(result.current.problem).toBeUndefined();
    expect(result.current.hasProblem).toBe(false);
  });
});
