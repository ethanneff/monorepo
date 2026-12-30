import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { configureTheme } from '@shared/components';
import {
  fireEvent,
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { palette } from '@/theme';
import { Field } from '../Field';
import { RevealContext } from '../reveal';
import { getStyles, makeReveal, noop, setTextSize } from '../testing';

const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
const PROBLEM = 'That doesn’t look like an email address.';

const getEdge = () =>
  getStyles(({ borderWidth = 0 }) => borderWidth > 0)[0]?.borderColor;

describe('field', () => {
  beforeEach(() => {
    configureTheme(palette);
    setTextSize(1);
  });

  afterEach(() => {
    announce.mockClear();
  });

  it.each([
    [1, 1],
    [2, 0],
  ])(
    'at %s times the text size, a search has %s hints',
    async (size, hints) => {
      setTextSize(size);
      await render(
        <Field
          kind="search"
          label="Search"
          onChange={noop}
          placeholder="A word"
        />,
      );

      expect(screen.queryAllByPlaceholderText('A word')).toHaveLength(hints);
    },
  );

  it.each(['code', 'line', 'note', 'search'] as const)(
    'takes a %s, and lights up while someone types',
    async (kind) => {
      const handleChange = jest.fn();
      await render(
        <Field
          kind={kind}
          label="Words"
          onChange={handleChange}
        />,
      );
      const field = screen.getByLabelText('Words');

      expect(getEdge()).toBe(palette.light.input);

      await fireEvent(field, 'focus');

      expect(getEdge()).toBe(palette.light.primary);

      await fireEvent.changeText(field, 'Snow');

      expect(handleChange).toHaveBeenCalledWith('Snow');
    },
  );

  it('says what is wrong under itself, out loud, and in view', async () => {
    const reveal = makeReveal();
    await render(
      <RevealContext value={reveal}>
        <Field
          error={PROBLEM}
          label="Email address"
          onChange={noop}
          value="ann"
        />
      </RevealContext>,
    );
    await fireEvent(screen.getByRole('alert', { name: PROBLEM }), 'layout');

    expect(getEdge()).toBe(palette.light.destructive);
    expect(announce).toHaveBeenCalledWith(PROBLEM);
    expect(reveal.show).toHaveBeenCalledTimes(1);
  });

  it('gives a note its text again, as an iPhone only then makes it taller', async () => {
    await render(
      <Field
        defaultValue="Snow"
        kind="note"
        label="Words"
        onChange={noop}
      />,
    );
    const field = screen.getByLabelText('Words');

    await fireEvent.changeText(field, 'Snow, and then rain');

    expect(field.props.defaultValue).toBe('Snow, and then rain');
  });

  it.each([
    ['at its end', 4, 1],
    ['near its start', 1, 0],
  ])(
    'takes the page along when someone types %s',
    async (_where, caret, times) => {
      const reveal = makeReveal();
      await render(
        <RevealContext value={reveal}>
          <Field
            defaultValue="Snow"
            kind="note"
            label="Words"
            onChange={noop}
          />
        </RevealContext>,
      );
      const field = screen.getByLabelText('Words');
      await fireEvent(field, 'focus');
      await fireEvent(field, 'selectionChange', {
        nativeEvent: { selection: { end: caret, start: caret } },
      });
      await fireEvent(field, 'layout');

      expect(reveal.end).toHaveBeenCalledTimes(times);
    },
  );

  it('can be cleared when it searches', async () => {
    const handleChange = jest.fn();
    await render(
      <Field
        kind="search"
        label="Search"
        onChange={handleChange}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Search'), 'snow');
    await userEvent.press(screen.getByRole('button', { name: 'Clear' }));

    expect(handleChange).toHaveBeenLastCalledWith('');
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });
});
