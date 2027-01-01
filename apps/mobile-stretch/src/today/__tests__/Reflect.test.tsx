import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { File } from 'expo-file-system';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from 'expo-image-picker';
import { Fragment } from 'react';
import { useStretch } from '@/store/store';
import { clearPhotos } from '@/store/testing';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { ConfirmBox } from '@/ui/ConfirmBox';
import { answer, findBox, pressAndGo, setTextSize } from '@/ui/testing';
import { ReflectScreen } from '../Reflect';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const finish =
  jest.fn<ReturnType<typeof useStretch.getState>['actions']['finish']>();
const actions = () => useStretch.getState().actions;
const real = actions().finish;

const camera = jest.mocked(launchCameraAsync);
const library = jest.mocked(launchImageLibraryAsync);
const permission = jest.mocked(requestCameraPermissionsAsync);

const picked = {
  assets: [{ height: 10, uri: 'file:///phone/picked.jpg', width: 10 }],
  canceled: false,
} as Awaited<ReturnType<typeof launchImageLibraryAsync>>;

const open = async () => {
  const { id } = actions().openToday(false);

  await render(
    <Fragment>
      <ReflectScreen route={{ params: { entryId: id } }} />
      <ConfirmBox />
    </Fragment>,
  );

  return id;
};

const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
};

const write = async () => {
  await fireEvent.changeText(
    screen.getByLabelText('Add a note, if you like'),
    'The kitchen',
  );
};

const stopSaving = () => {
  useStretch.setState((state) => ({ actions: { ...state.actions, finish } }));
};

const failOnce = async () => {
  const id = await open();

  await write();
  await fireEvent.press(screen.getByRole('radio', { name: /^4 of 5/u }));
  stopSaving();
  finish.mockReturnValueOnce('notSaved').mockImplementation(real);
  await press('Save this day');

  return id;
};

describe('reflect', () => {
  beforeEach(() => {
    setTextSize(1);
    clearPhotos();
    new File('file:///phone/picked.jpg').writeSync('photo');
    actions().removeAll();
    useStretch.setState((state) => ({
      actions: { ...state.actions, finish: real },
    }));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('saves the draft with every change', async () => {
    const id = await open();

    await write();

    expect(useStretch.getState().drafts[id].note).toBe('The kitchen');

    await screen.unmount();
    await open();

    expect(screen.getByDisplayValue('The kitchen')).toBeTruthy();
  });

  it('keeps the rating and the photo when someone leaves', async () => {
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: /^4 of 5/u }));
    library.mockResolvedValueOnce(picked);
    await press('Choose a photo');
    await screen.unmount();

    const id = await open();

    expect(
      screen.getByRole('radio', { checked: true, name: /^4 of 5/u }),
    ).toBeTruthy();
    expect(screen.getByLabelText('Your photo')).toBeTruthy();

    await press('Save this day');

    expect(useStretch.getState().entries[id]).toMatchObject({
      longer: 4,
      photo: expect.any(String),
      status: 'done',
    });
  });

  it('adds what was written here to a day another phone finished', async () => {
    const id = await open();

    await act(() => {
      useStretch.setState(({ entries }) => ({
        entries: {
          ...entries,
          [id]: { ...entries[id], note: 'The pier', status: 'done' },
        },
      }));
    });
    await write();
    await press('Save this day');

    expect(useStretch.getState().entries[id].note).toBe(
      'The pier\n\nThe kitchen',
    );
    expect(fakeNavigation.dispatch).toHaveBeenCalledTimes(1);
  });

  describe('when the phone can’t save', () => {
    it('says so and keeps everything', async () => {
      await failOnce();

      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.getByDisplayValue('The kitchen')).toBeTruthy();
      expect(
        screen.getByRole('radio', { checked: true, name: /^4 of 5/u }),
      ).toBeTruthy();
      expect(fakeNavigation.dispatch).not.toHaveBeenCalled();
    });

    it('says so again when it fails again', async () => {
      await failOnce();
      finish.mockReturnValueOnce('notSaved');
      await press('Try again');

      expect(screen.queryByRole('alert')).toBeNull();
      await expect(screen.findByRole('alert')).resolves.toBeTruthy();
      expect(fakeNavigation.dispatch).not.toHaveBeenCalled();
    });

    it('tries again with the same answer', async () => {
      const id = await failOnce();

      await press('Try again');

      expect(useStretch.getState().entries[id]).toMatchObject({
        longer: 4,
        note: 'The kitchen',
        status: 'done',
      });
      expect(fakeNavigation.dispatch).toHaveBeenCalledTimes(1);
    });
  });

  it('says so when a photo could not be kept, and saves the rest', async () => {
    const id = await open();
    const { saveDraft } = actions();

    useStretch.setState((state) => ({
      actions: { ...state.actions, saveDraft: () => 'photoFailed' },
    }));
    library.mockResolvedValueOnce(picked);
    await press('Choose a photo');

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByLabelText('Your photo')).toBeNull();

    useStretch.setState((state) => ({
      actions: { ...state.actions, saveDraft },
    }));
    await press('Save this day');

    expect(useStretch.getState().entries[id].status).toBe('done');
    expect(fakeNavigation.dispatch).toHaveBeenCalledTimes(1);
  });

  it('asks for the camera only when it is chosen', async () => {
    await open();

    expect(permission).not.toHaveBeenCalled();

    camera.mockResolvedValueOnce(picked);
    await press('Take a photo');

    expect(permission).toHaveBeenCalledTimes(1);

    await pressAndGo(screen.getByRole('button', { name: 'Remove the photo' }));

    expect(findBox()).toBeDefined();
    expect(screen.getByLabelText('Your photo')).toBeTruthy();

    await answer('Remove');

    expect(screen.queryByLabelText('Your photo')).toBeNull();
  });

  it('removes a chosen photo at once, whose original stays', async () => {
    await open();
    library.mockResolvedValueOnce(picked);
    await press('Choose a photo');
    await press('Remove the photo');

    expect(screen.queryByLabelText('Your photo')).toBeNull();
  });

  it('says how to allow the camera after a no', async () => {
    await open();
    permission.mockResolvedValueOnce({
      canAskAgain: false,
      granted: false,
    } as Awaited<ReturnType<typeof requestCameraPermissionsAsync>>);
    await press('Take a photo');

    expect(camera).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Open Settings' })).toBeTruthy();
  });

  it('says so when the camera doesn’t open', async () => {
    await open();
    camera.mockRejectedValueOnce(new Error('No camera'));
    await press('Take a photo');

    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('leads back from a challenge that is no longer open', async () => {
    const id = await open();

    await screen.unmount();
    await act(() => {
      actions().finish(id, {});
    });
    await render(<ReflectScreen route={{ params: { entryId: id } }} />);

    expect(screen.queryByRole('button', { name: 'Save this day' })).toBeNull();

    await press('Back to today');

    expect(fakeNavigation.navigate).toHaveBeenCalledWith(
      'Tabs',
      { screen: 'Today' },
      { pop: true },
    );
  });
});
