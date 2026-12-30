import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  fireEvent,
  isHiddenFromAccessibility,
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { EmptyState } from '../EmptyState';
import { Notice } from '../Notice';
import { RevealContext } from '../reveal';
import { SectionTitle } from '../SectionTitle';
import { Stat } from '../Stat';
import { makeReveal, setTextSize } from '../testing';

const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

describe('notice', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  afterEach(() => {
    announce.mockClear();
  });

  it('reads an error out as soon as it appears', async () => {
    await render(
      <Notice
        text="That didn’t save."
        tone="error"
      />,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(announce).toHaveBeenCalledWith('That didn’t save.');
  });

  it.each(['info', 'offline'] as const)('is quiet about %s', async (tone) => {
    await render(
      <Notice
        text="You’re offline."
        tone={tone}
      />,
    );

    expect(screen.getByText('You’re offline.')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(announce).not.toHaveBeenCalled();
  });

  it('reads the answer to a tap out', async () => {
    await render(
      <Notice
        isNew
        text="Oddquest+ is on."
      />,
    );

    expect(announce).toHaveBeenCalledWith('Oddquest+ is on.');
  });

  it.each([
    ['an error', { tone: 'error' }, 1],
    ['an answer', { isNew: true }, 1],
    ['a fact', {}, 0],
  ] as const)('brings %s into view, once', async (_what, kind, times) => {
    const reveal = makeReveal();
    await render(
      <RevealContext value={reveal}>
        <Notice
          text="That didn’t save."
          // eslint-disable-next-line react/jsx-props-no-spreading
          {...kind}
        />
      </RevealContext>,
    );
    const [box] = screen.container.queryAll(
      ({ props }) => props.onLayout !== undefined,
    );
    await fireEvent(box, 'layout');
    await fireEvent(box, 'layout');

    expect(reveal.show).toHaveBeenCalledTimes(times);
  });

  it('offers a way out', async () => {
    const handlePress = jest.fn();
    await render(
      <Notice
        action={{ onPress: handlePress, title: 'Try again' }}
        text="That didn’t save."
        tone="error"
      />,
    );
    await userEvent.press(screen.getByRole('button', { name: 'Try again' }));

    expect(handlePress).toHaveBeenCalledTimes(1);
  });
});

describe('emptyState', () => {
  it('says what will be here and how to start', async () => {
    const handlePress = jest.fn();
    await render(
      <EmptyState
        action={{ onPress: handlePress, title: 'Show me today’s' }}
        detail="Finish a challenge and the day is kept here."
        title="No memories yet"
      />,
    );
    await userEvent.press(
      screen.getByRole('button', { name: 'Show me today’s' }),
    );

    expect(handlePress).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('header', { name: 'No memories yet' }),
    ).toBeTruthy();
  });
});

describe('stat', () => {
  it('reads its number and label together', async () => {
    await render(
      <Stat
        label="days in a row"
        value={25}
      />,
    );

    expect(screen.getByLabelText('25 days in a row')).toBeTruthy();
  });
});

describe('sectionTitle', () => {
  it('is a heading with an action of its own', async () => {
    const handlePress = jest.fn();
    await render(
      <SectionTitle
        action={{ onPress: handlePress, title: 'See all' }}
        title="Memories"
      />,
    );
    await userEvent.press(screen.getByRole('button', { name: 'See all' }));

    expect(handlePress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('header', { name: 'Memories' })).toBeTruthy();
  });
});

describe('icons', () => {
  it.each([
    <Notice
      key="notice"
      text="You’re offline."
      tone="offline"
    />,
    <EmptyState
      detail="Finish a challenge and the day is kept here."
      icon="image-multiple-outline"
      key="empty"
      title="No memories yet"
    />,
  ])('are not read out', async (part) => {
    await render(part);
    const [icon] = screen.container.queryAll(
      ({ type }) => type === 'MaterialCommunityIcons',
    );

    expect(isHiddenFromAccessibility(icon)).toBe(true);
  });
});
