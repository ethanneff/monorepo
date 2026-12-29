import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { Heading } from '../Heading';
import { RevealContext } from '../reveal';
import { makeReveal, setTextSize } from '../testing';
import { NEW_PART_MS } from '../useNewPart';

const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
const reveal = makeReveal();

const show = (isNew: boolean) => (
  <RevealContext value={reveal}>
    <Heading
      isNew={isNew}
      size="title"
      title="Did that minute feel longer?"
    />
  </RevealContext>
);

const wait = (time: number) =>
  act(() => {
    jest.advanceTimersByTime(time);
  });

describe('a part that replaced another', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    setTextSize(1);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('takes the page and the screen reader along, once it is on the screen', async () => {
    await render(show(true));
    await wait(NEW_PART_MS - 1);

    // Any sooner, an iPhone doesn't find it and starts over at the back button.
    expect(focus).not.toHaveBeenCalled();

    await wait(1);

    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');
    expect(reveal.start).toHaveBeenCalledTimes(1);
  });

  it('leaves the focus alone when a screen just opens', async () => {
    await render(show(false));
    await wait(NEW_PART_MS);

    expect(focus).not.toHaveBeenCalled();
    expect(reveal.start).not.toHaveBeenCalled();
  });

  it('does nothing when it is gone before then', async () => {
    await render(show(true));
    await screen.unmount();
    await wait(NEW_PART_MS);

    expect(focus).not.toHaveBeenCalled();
  });
});
