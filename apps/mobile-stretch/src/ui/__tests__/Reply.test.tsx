import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { Reply } from '../Reply';
import { RevealContext } from '../reveal';
import { makeReveal, setTextSize } from '../testing';

const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
const reveal = makeReveal();

const show = (text: string) => (
  <RevealContext value={reveal}>
    <Reply text={text} />
  </RevealContext>
);

const layOut = async () => {
  const [part] = screen.container.queryAll(
    ({ props }) => props.onLayout !== undefined,
  );

  await fireEvent(part, 'layout');
};

describe('reply', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setTextSize(1);
  });

  it('is read out and comes into view when someone answers', async () => {
    await render(show(''));
    await layOut();

    expect(reveal.show).not.toHaveBeenCalled();

    await screen.rerender(show('Quite long'));
    await layOut();

    expect(announce).toHaveBeenCalledWith('Quite long');
    expect(reveal.show).toHaveBeenCalledTimes(1);
  });

  it('is no news when the answer was there before', async () => {
    await render(show('Quite long'));
    await layOut();

    expect(screen.getByText('Quite long')).toBeTruthy();
    expect(announce).not.toHaveBeenCalled();
    expect(reveal.show).not.toHaveBeenCalled();
  });
});
