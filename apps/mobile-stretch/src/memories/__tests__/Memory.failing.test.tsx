import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  act,
  fireEvent,
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';
import { Fragment } from 'react';
import { makeEntry } from '@/rules/testing';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { ConfirmBox } from '@/ui/ConfirmBox';
import { answer } from '@/ui/testing';
import { AGAIN_MS } from '@/ui/usePageProblem';
import { MemoryScreen } from '../Memory';

const user = userEvent.setup({
  advanceTimers: (delay) => {
    jest.advanceTimersByTime(delay);
  },
});

const today = '2026-12-28';
const get = () => useStretch.getState();

const press = async (name: string) => {
  await user.press(screen.getByRole('button', { name }));
};

const open = () =>
  render(
    <Fragment>
      <MemoryScreen route={{ params: { entryId: 'a' } }} />
      <ConfirmBox />
    </Fragment>,
  );

/** A phone that can't save, as a full one. */
const refuse = (name: 'removeEntry' | 'setPhoto') => {
  useStretch.setState(({ actions }) => ({
    actions: { ...actions, [name]: () => 'notSaved' },
  }));
};

const { actions: usual } = get();

describe('a memory that something else happens to', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at(today, 12) });
    jest.clearAllMocks();
    useStretch.setState({
      actions: usual,
      drafts: {},
      entries: {
        a: makeEntry(today, { id: 'a', note: 'Kept', photo: 'a.png' }),
      },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows what was begun here with the note from another phone', async () => {
    useStretch.setState({
      drafts: { a: { note: 'Half a thought' } },
      entries: { a: makeEntry(today, { id: 'a', status: 'active' }) },
    });
    get().actions.mergeRemote({
      entries: [
        makeEntry(today, { id: 'a', note: 'From there', updatedAt: 5 }),
      ],
    });
    await open();

    const field = screen.getByLabelText('Your note');

    expect(field.props.defaultValue).toBe('From there\n\nHalf a thought');

    await fireEvent.changeText(field, 'From there\n\nHalf a thought, whole');
    await press('Save note');

    expect(get().entries.a.note).toBe('From there\n\nHalf a thought, whole');
  });

  it('is not called deleted when the phone could not delete it', async () => {
    refuse('removeEntry');
    await open();
    await press('Delete this memory');
    await answer('Delete');

    expect(screen.getByText(/couldn’t delete this memory/u)).toBeTruthy();
    expect(fakeNavigation.goBack).not.toHaveBeenCalled();
  });

  it('says it again when it fails again', async () => {
    refuse('removeEntry');
    await open();
    await press('Delete this memory');
    await answer('Delete');
    await press('Delete this memory');
    await answer('Delete');

    expect(screen.queryByText(/couldn’t delete this memory/u)).toBeNull();

    await act(() => {
      jest.advanceTimersByTime(AGAIN_MS);
    });

    expect(screen.getByText(/couldn’t delete this memory/u)).toBeTruthy();
  });

  it('shows that a changed note is saved, until it is changed again', async () => {
    await open();
    await press('Edit note');
    await fireEvent.changeText(screen.getByLabelText('Your note'), 'Changed');
    await press('Save note');

    expect(screen.getByText('Note saved')).toBeTruthy();

    await press('Edit note');
    await press('Cancel');

    expect(screen.queryByText('Note saved')).toBeNull();
  });

  it('says when its photo could not be removed', async () => {
    refuse('setPhoto');
    await open();
    await press('Remove photo');
    await answer('Remove');

    expect(screen.getByText(/couldn’t remove the photo/u)).toBeTruthy();
  });
});
