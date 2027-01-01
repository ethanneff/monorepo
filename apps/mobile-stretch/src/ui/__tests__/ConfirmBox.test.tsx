import { beforeEach, describe, expect, it } from '@jest/globals';
import { configureTheme } from '@shared/components';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { act } from 'react';
import { palette } from '@/theme';
import { confirm } from '../confirm';
import { ConfirmBox } from '../ConfirmBox';
import { answer, findBox, getStyles, setTextSize } from '../testing';

const question = {
  action: 'Delete',
  detail: 'Nobody can bring it back.',
  isDestructive: true,
  keep: 'Keep it',
  title: 'Delete this memory?',
};

const ask = async (asked: Parameters<typeof confirm>[0] = question) => {
  let result: Promise<boolean> = Promise.resolve(false);

  await render(<ConfirmBox />);
  await act(async () => {
    result = confirm(asked);
    await Promise.resolve();
  });

  return { result };
};

const goBack = async () => {
  await fireEvent(findBox() ?? screen.container, 'requestClose');
};

const getAnswers = () =>
  screen
    .getAllByRole('button')
    .map(({ props }) => props.accessibilityLabel as string);

describe('confirm', () => {
  beforeEach(() => {
    configureTheme(palette);
    setTextSize(1);
  });

  it('shows nothing until something is asked', async () => {
    await render(<ConfirmBox />);

    expect(findBox()).toBeUndefined();
  });

  it('asks with the safe answer first and the other in red', async () => {
    const { result } = await ask();

    expect(
      screen.getByRole('header', { name: 'Delete this memory?' }),
    ).toBeTruthy();
    expect(getAnswers()).toStrictEqual(['Keep it', 'Delete']);
    expect(
      getStyles(({ borderColor }) => borderColor === palette.light.destructive),
    ).not.toHaveLength(0);

    await answer('Delete');

    await expect(result).resolves.toBe(true);
    expect(findBox()).toBeUndefined();
  });

  it('keeps things with the safe answer', async () => {
    const { result } = await ask();
    await answer('Keep it');

    await expect(result).resolves.toBe(false);
  });

  it('keeps things with Back', async () => {
    const { result } = await ask();
    await goBack();

    await expect(result).resolves.toBe(false);
    expect(findBox()).toBeUndefined();
  });

  it('only tells something when there is nothing to keep', async () => {
    const { result } = await ask({ action: 'OK', title: 'All is deleted' });

    expect(getAnswers()).toStrictEqual(['OK']);

    await answer('OK');

    await expect(result).resolves.toBe(true);
  });

  it('asks one thing after another', async () => {
    const { result } = await ask();
    const second = confirm({ ...question, title: 'And this one?' });

    expect(screen.queryByText('And this one?')).toBeNull();

    await answer('Keep it');
    await answer('Delete');

    await expect(result).resolves.toBe(false);
    await expect(second).resolves.toBe(true);
  });
});
