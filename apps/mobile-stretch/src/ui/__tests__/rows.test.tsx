import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  render,
  screen,
  userEvent,
  within,
} from '@testing-library/react-native';
import { ListRow } from '../ListRow';
import { MemoryRow } from '../MemoryRow';
import { OptionTile } from '../OptionTile';
import { PlusRow } from '../PlusRow';
import { LARGEST_TEXT, noop, setTextSize } from '../testing';

const getPhotos = () =>
  screen.container.queryAll(({ type }) => type === 'Image');

const getIcons = () =>
  screen.container
    .queryAll(({ type }) => type === 'MaterialCommunityIcons')
    .map(({ props }) => props.name as string);

describe('listRow', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it('opens something', async () => {
    const handlePress = jest.fn();
    await render(
      <ListRow
        detail="Every day"
        icon="bell-outline"
        onPress={handlePress}
        title="Reminder"
        value="9:00 AM"
      />,
    );
    await userEvent.press(
      screen.getByRole('button', { name: 'Reminder, Every day, 9:00 AM' }),
    );

    expect(handlePress).toHaveBeenCalledTimes(1);
    expect(getIcons()).toContain('chevron-right');
  });

  it.each([true, false])('is a switch that is on: %s', async (isOn) => {
    const handlePress = jest.fn();
    await render(
      <ListRow
        isOn={isOn}
        onPress={handlePress}
        title="Usage statistics"
      />,
    );
    await userEvent.press(
      screen.getByRole('switch', { checked: isOn, name: 'Usage statistics' }),
    );

    expect(handlePress).toHaveBeenCalledTimes(1);
    expect(getIcons()).not.toContain('chevron-right');
  });

  it('only shows a value when it opens nothing', async () => {
    await render(
      <ListRow
        title="Version"
        value="1.0.0"
      />,
    );

    expect(
      screen.getByLabelText('Version, 1.0.0').props.accessibilityState,
    ).toBeUndefined();
    expect(screen.queryByRole('button')).toBeNull();
    expect(getIcons()).not.toContain('chevron-right');
  });
});

describe('plusRow', () => {
  it('says it is part of Oddquest+ and opens', async () => {
    const handlePress = jest.fn();
    await render(
      <PlusRow
        detail="Up to three more a day"
        icon="plus-circle-outline"
        onPress={handlePress}
        title="Extra challenges"
      />,
    );
    await userEvent.press(
      screen.getByRole('button', {
        name: 'Extra challenges, part of Oddquest+, Up to three more a day',
      }),
    );

    expect(handlePress).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Oddquest+')).toBeTruthy();
  });
});

describe('optionTile', () => {
  it.each(['checkbox', 'radio'] as const)(
    'is a %s with its explanation',
    async (role) => {
      const handlePress = jest.fn();
      await render(
        <OptionTile
          checked
          detail="Small things, close to home"
          onPress={handlePress}
          role={role}
          title="Gentle"
        />,
      );
      await userEvent.press(
        screen.getByRole(role, {
          checked: true,
          name: 'Gentle, Small things, close to home',
        }),
      );

      expect(handlePress).toHaveBeenCalledTimes(1);
    },
  );
});

describe('optionTile at the largest text', () => {
  it('gives its words the whole width under the icon', async () => {
    setTextSize(LARGEST_TEXT);
    await render(
      <OptionTile
        checked={false}
        icon="compass-outline"
        onPress={noop}
        role="checkbox"
        title="Adventurous"
      />,
    );
    const beside = screen
      .getByRole('checkbox')
      .queryAll(
        ({ props }) =>
          (props as { flexDirection?: string }).flexDirection === 'row',
      )
      .flatMap((part) => within(part).queryAllByText('Adventurous'));

    expect(beside).toHaveLength(0);
    expect(screen.getByText('Adventurous')).toBeTruthy();
  });
});

const row = ({ note, photoUri }: { note?: string; photoUri?: string }) => (
  <MemoryRow
    category="mindful"
    challenge="Watch the sky for a whole minute."
    day="2026-12-22"
    note={note}
    onPress={noop}
    photoUri={photoUri}
  />
);

describe('memoryRow', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-28T12:00:00Z') });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the day, the challenge, and only the first line of the note', async () => {
    await render(row({ note: '\n  Pink, then grey.\nI stayed for ten.' }));

    expect(screen.getByText('Tuesday, December 22')).toBeTruthy();
    expect(screen.getByText('Pink, then grey.')).toBeTruthy();
    expect(screen.queryByText(/ten/u)).toBeNull();
    expect(
      screen.getByRole('button', {
        name: 'Tuesday, December 22. Mindful. Watch the sky for a whole minute. Pink, then grey.',
      }),
    ).toBeTruthy();
  });

  it('has a picture only when there is a photo', async () => {
    const { rerender } = await render(row({}));

    expect(getPhotos()).toHaveLength(0);

    await rerender(row({ photoUri: 'file:///phone/a.jpg' }));

    expect(getPhotos()).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: /With a photo\.$/u }),
    ).toBeTruthy();
  });

  it('drops the last photo when a list uses the row again', async () => {
    const { rerender } = await render(row({ photoUri: 'file:///phone/a.jpg' }));
    await rerender(row({ photoUri: 'file:///phone/b.jpg' }));

    expect(getPhotos()[0].props.recyclingKey).toBe('file:///phone/b.jpg');
  });

  it('leaves out an empty note', async () => {
    await render(row({ note: '  \n ' }));

    expect(
      screen.getByRole('button', {
        name: 'Tuesday, December 22. Mindful. Watch the sky for a whole minute.',
      }),
    ).toBeTruthy();
  });
});
