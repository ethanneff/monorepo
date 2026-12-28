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
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';
import { File } from 'expo-file-system';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from 'expo-image-picker';
import { Fragment } from 'react';
import { AccessibilityInfo } from 'react-native';
import { makeEntry } from '@/rules/testing';
import { useStretch } from '@/store/store';
import { at, clearPhotos } from '@/store/testing';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { type Entry } from '@/types';
import { ConfirmBox } from '@/ui/ConfirmBox';
import { answer, findBox, setTextSize } from '@/ui/testing';
import { MemoryScreen } from '../Memory';

const device = jest.requireMock<{ isDevice: boolean }>('expo-device');
const user = userEvent.setup({
  advanceTimers: (delay) => {
    jest.advanceTimersByTime(delay);
  },
});
const picked = 'file:///phone/picked.png';

const getEntry = () => useStretch.getState().entries.a;

const press = async (name: string) => {
  await user.press(screen.getByRole('button', { name }));
};

const memory = (
  <Fragment>
    <MemoryScreen route={{ params: { entryId: 'a' } }} />
    <ConfirmBox />
  </Fragment>
);

const open = async (changes?: Partial<Entry>) => {
  useStretch.setState({
    drafts: {},
    entries: {
      a: makeEntry('2026-12-22', {
        challengeId: 'mindful-010',
        id: 'a',
        note: 'Pink sky',
        ...changes,
      }),
    },
  });

  return render(memory);
};

describe('memory', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28', 12) });
    jest.clearAllMocks();
    clearPhotos();
    new File(picked).writeSync('picture');
    setTextSize(1);
  });

  afterEach(() => {
    jest.replaceProperty(device, 'isDevice', true);
    jest.useRealTimers();
  });

  it('shows the day, the note, and how it felt', async () => {
    await open({ longer: 4, note: 'Pink sky' });

    expect(
      screen.getByRole('header', { name: /^Tuesday, December\s22$/u }),
    ).toBeTruthy();
    expect(screen.getByText('Pink sky')).toBeTruthy();
    expect(screen.getByLabelText('Mindful, Felt a bit longer')).toBeTruthy();
  });

  it('changes the note', async () => {
    await open();
    await press('Edit note');
    await fireEvent.changeText(
      screen.getByLabelText('Your note'),
      'Pink sky, then rain',
    );
    await press('Save note');

    expect(getEntry().note).toBe('Pink sky, then rain');
    expect(screen.getByText('Pink sky, then rain')).toBeTruthy();
  });

  it('says when the phone could not save the note, and keeps the words', async () => {
    await open();
    await press('Edit note');
    await fireEvent.changeText(
      screen.getByLabelText('Your note'),
      'Pink sky, then rain',
    );

    const { actions } = useStretch.getState();

    useStretch.setState({
      actions: { ...actions, saveNote: () => 'notSaved' },
    });
    await press('Save note');
    useStretch.setState({ actions });

    expect(
      screen.getByRole('alert', {
        name: 'Your phone couldn’t save this. Everything you wrote is still here.',
      }),
    ).toBeTruthy();
    expect(screen.getByDisplayValue('Pink sky, then rain')).toBeTruthy();

    await press('Try again');

    expect(getEntry().note).toBe('Pink sky, then rain');
  });

  it('comes back to words that were not saved', async () => {
    const { unmount } = await open();

    await press('Edit note');
    await fireEvent.changeText(screen.getByLabelText('Your note'), 'Half a');
    await unmount();
    await render(memory);

    expect(screen.getByDisplayValue('Half a')).toBeTruthy();
    expect(getEntry().note).toBe('Pink sky');
  });

  it('asks before it drops changed words, but not unchanged ones', async () => {
    await open();
    await press('Edit note');
    await press('Cancel');

    expect(findBox()).toBeUndefined();

    await press('Edit note');
    await fireEvent.changeText(screen.getByLabelText('Your note'), 'Other');
    await press('Cancel');

    await answer('Keep writing');

    expect(screen.getByDisplayValue('Other')).toBeTruthy();

    await press('Cancel');
    await answer('Discard');

    expect(screen.getByText('Pink sky')).toBeTruthy();
    expect(getEntry().note).toBe('Pink sky');
  });

  it('changes how the day felt, and says so', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    await open({ longer: 1 });

    expect(screen.queryByRole('radio')).toBeNull();

    await press('Change how it felt');
    await user.press(screen.getByRole('radio', { name: /^5 of 5/u }));

    expect(getEntry().longer).toBe(5);
    expect(screen.getByLabelText('Mindful, Felt much longer')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(announce).toHaveBeenCalledWith('Saved. Felt much longer');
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

  it('says when the phone could not save how it felt', async () => {
    await open({ longer: 1 });

    const { actions } = useStretch.getState();

    useStretch.setState({
      actions: { ...actions, setRating: () => 'notSaved' },
    });
    await press('Change how it felt');
    await user.press(screen.getByRole('radio', { name: /^5 of 5/u }));
    useStretch.setState({ actions });

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('radio', { name: /^1 of 5/u })).toBeChecked();
  });

  it('adds a photo and removes it after a question', async () => {
    jest.mocked(launchImageLibraryAsync).mockResolvedValueOnce({
      assets: [{ height: 3, uri: picked, width: 4 }],
      canceled: false,
    });
    await open();
    await press('Choose a photo');

    expect(getEntry().photo).toBeDefined();

    await press('Remove photo');

    expect(getEntry().photo).toBeDefined();

    await answer('Remove');

    expect(getEntry().photo).toBeUndefined();
    expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeTruthy();
  });

  it('asks for the camera only when it is chosen, and says how to allow it', async () => {
    await open();

    expect(requestCameraPermissionsAsync).not.toHaveBeenCalled();

    jest.mocked(requestCameraPermissionsAsync).mockResolvedValueOnce({
      canAskAgain: false,
      granted: false,
    } as Awaited<ReturnType<typeof requestCameraPermissionsAsync>>);
    await press('Take a photo');

    expect(launchCameraAsync).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Open Settings' })).toBeTruthy();
  });

  it('never opens a camera that is not there, which would close the app', async () => {
    jest.replaceProperty(device, 'isDevice', false);
    await open();
    await press('Take a photo');

    expect(requestCameraPermissionsAsync).not.toHaveBeenCalled();
    expect(launchCameraAsync).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        'The camera didn’t open. You can choose a photo instead.',
      ),
    ).toBeTruthy();
  });

  it('says when a photo could not be kept', async () => {
    jest.mocked(launchImageLibraryAsync).mockResolvedValueOnce({
      assets: [{ height: 3, uri: 'file:///phone/gone.png', width: 4 }],
      canceled: false,
    });
    await open();
    await press('Choose a photo');

    expect(
      screen.getByText('That photo could not be kept. Try another one.'),
    ).toBeTruthy();
  });

  it('is deleted only after a question', async () => {
    await open();
    await press('Delete this memory');

    expect(getEntry().deletedAt).toBeUndefined();

    await answer('Delete');

    expect(getEntry().deletedAt).toBeDefined();
    expect(fakeNavigation.goBack).toHaveBeenCalledTimes(1);
  });

  it('says so when the memory is gone', async () => {
    await open({ deletedAt: 1 });

    expect(screen.getByText('This memory is gone')).toBeTruthy();
  });
});
