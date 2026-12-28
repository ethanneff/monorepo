import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { ActionButton } from '../ActionButton';
import { setTextSize } from '../testing';

const handlePress = jest.fn();

describe('actionButton', () => {
  beforeEach(() => {
    setTextSize(1);
    handlePress.mockClear();
  });

  it.each(['main', 'quiet'] as const)('reports a tap when %s', async (kind) => {
    await render(
      <ActionButton
        kind={kind}
        onPress={handlePress}
        title="Done it"
      />,
    );
    await userEvent.press(screen.getByRole('button', { name: 'Done it' }));

    expect(handlePress).toHaveBeenCalledTimes(1);
  });

  it('can be off', async () => {
    await render(
      <ActionButton
        disabled
        onPress={handlePress}
        title="Continue"
      />,
    );
    await userEvent.press(screen.getByRole('button', { disabled: true }));

    expect(handlePress).not.toHaveBeenCalled();
  });

  it('is busy, keeps its name, and takes no second tap while it loads', async () => {
    await render(
      <ActionButton
        loading
        onPress={handlePress}
        title="Start my free trial"
      />,
    );
    await userEvent.press(
      screen.getByRole('button', { busy: true, name: 'Start my free trial' }),
    );

    expect(handlePress).not.toHaveBeenCalled();
  });
});
