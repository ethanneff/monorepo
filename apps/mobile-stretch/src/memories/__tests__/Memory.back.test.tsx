import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  createNavigationContainerRef,
  createStaticNavigation,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Fragment } from 'react';
import { Keyboard } from 'react-native';
import { type Routes } from '@/navigation/routes';
import { makeEntry } from '@/rules/testing';
import { useStretch } from '@/store/store';
import { ConfirmBox } from '@/ui/ConfirmBox';
import { answer, findBox, setTextSize } from '@/ui/testing';
import { Words } from '@/ui/Words';
import { MemoryScreen } from '../Memory';

const dismiss = jest.spyOn(Keyboard, 'dismiss');

const Tabs = () => <Words title="The list" />;

const settle = async () => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
};

/** Opens a memory over the list, and its note for editing. */
const openEditor = async () => {
  const Navigation = createStaticNavigation(
    createNativeStackNavigator({ screens: { Memory: MemoryScreen, Tabs } }),
  );
  const navigation = createNavigationContainerRef<Routes>();

  useStretch.setState({
    drafts: {},
    entries: {
      a: makeEntry('2026-12-22', {
        challengeId: 'mindful-010',
        id: 'a',
        note: 'Pink sky',
      }),
    },
  });
  await render(
    <Fragment>
      <Navigation
        initialState={{
          index: 1,
          routes: [
            { name: 'Tabs' },
            { name: 'Memory', params: { entryId: 'a' } },
          ],
        }}
        ref={navigation}
      />
      <ConfirmBox />
    </Fragment>,
  );
  await settle();
  await fireEvent.press(screen.getByRole('button', { name: 'Edit note' }));
  await settle();

  return {
    getPath: () => navigation.getState().routes.map(({ name }) => name),
    goBack: async () => {
      await act(() => {
        navigation.goBack();
      });
      await settle();
    },
    openElsewhere: async () => {
      await act(() => {
        navigation.reset({ routes: [{ name: 'Tabs' }] });
      });
      await settle();
    },
  };
};

describe('back while editing a note', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    setTextSize(1);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('leaves the edit, and then the memory', async () => {
    const { getPath, goBack } = await openEditor();

    await goBack();

    expect(getPath()).toStrictEqual(['Tabs', 'Memory']);
    expect(screen.getByText('Pink sky')).toBeTruthy();

    await goBack();

    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('asks before it drops changed words', async () => {
    const { getPath, goBack } = await openEditor();

    await fireEvent.changeText(screen.getByLabelText('Your note'), 'Rain');
    await goBack();

    expect(findBox()).toBeDefined();
    // It would cover the answers on a small phone.
    expect(dismiss).toHaveBeenCalledTimes(1);

    await answer('Keep writing');

    expect(screen.getByDisplayValue('Rain')).toBeTruthy();

    await goBack();
    await answer('Discard');
    await settle();

    expect(screen.getByText('Pink sky')).toBeTruthy();
    expect(getPath()).toStrictEqual(['Tabs', 'Memory']);
  });

  it('says that the note is saved where the focus goes', async () => {
    await openEditor();
    await fireEvent.changeText(screen.getByLabelText('Your note'), 'Rain');
    await fireEvent.press(screen.getByRole('button', { name: 'Save note' }));
    await settle();

    expect(screen.getByLabelText(/\. Note saved$/u)).toBeTruthy();
  });

  it('lets a tapped reminder through, and keeps the words', async () => {
    const { getPath, openElsewhere } = await openEditor();

    await fireEvent.changeText(screen.getByLabelText('Your note'), 'Rain');
    await openElsewhere();

    expect(getPath()).toStrictEqual(['Tabs']);
    expect(useStretch.getState().drafts.a.note).toBe('Rain');
  });
});
