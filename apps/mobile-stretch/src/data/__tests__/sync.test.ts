import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  addEventListener,
  type NetInfoChangeHandler,
} from '@react-native-community/netinfo';
import { waitFor } from '@testing-library/react-native';
import { makeEntry } from '@/rules/testing';
import { selectToday, selectUnsent } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { capture, supabase } from '@/testing/accountServices';
import { clearBackend, CODE } from '@/testing/backend';
import { standIn } from '@/testing/purchases';
import { noop } from '@/ui/testing';
import { deleteEverything, sendCode, signIn, signOut } from '../account';
import { push } from '../remote';
import { getSyncOwner, useStatus } from '../status';
import { syncNow } from '../sync';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../client', () => jest.requireActual('@/testing/accountServices'));

// Only the first sync starts listening, and every test ends by forgetting calls.
const connection: { change?: NetInfoChangeHandler } = {};

jest.mocked(addEventListener).mockImplementation((listener) => {
  connection.change = listener;

  return noop;
});

const get = () => useStretch.getState();

const enter = async (email: string) => {
  await sendCode(email);

  return signIn(email, CODE);
};

const write = (note: string) => {
  const { actions } = get();
  const { id } = actions.openToday(true);

  actions.finish(id, { longer: 4, note });

  return id;
};

const getNotes = () =>
  Object.values(get().entries)
    .map(({ note }) => note)
    .sort((a = '', b = '') => a.localeCompare(b));

/** Forgets the phone, but not the server. */
const takeNewPhone = () => signOut('remove');

describe('syncing with an account', () => {
  beforeEach(async () => {
    clearBackend();
    standIn.set('free');
    await syncNow();
  });

  afterEach(async () => {
    standIn.set('free');
    await signOut('remove');
  });

  afterAll(async () => {
    await supabase.auth.stopAutoRefresh();
  });

  it('does nothing while nobody owns the data', async () => {
    expect.assertions(2);

    write('A guest');
    await syncNow();

    expect(getSyncOwner()).toBeUndefined();
    expect(selectUnsent(get())).toHaveLength(1);
  });

  it('brings everything back on a second phone', async () => {
    expect.assertions(4);

    get().actions.setStartingPace(4);
    get().actions.setReminder({ hour: 7, minute: 30 });
    get().actions.finishOnboarding();
    get().actions.startJourney('courage', true);
    write('First day');

    await expect(enter('ann@example.com')).resolves.toBe('done');

    const { choices, entries, journey, onboarding, paces, reminder, seed } =
      get();
    const phone = {
      choices,
      entries,
      journey,
      onboarding: { finishedAt: onboarding.finishedAt },
      paces,
      reminder,
      seed,
    };

    await takeNewPhone();

    expect(getNotes()).toStrictEqual([]);

    await enter('ann@example.com');

    expect(get()).toMatchObject(phone);
    expect(selectUnsent(get())).toHaveLength(0);
  });

  it('never mixes a second person’s data with the first’s', async () => {
    expect.assertions(4);

    write('Ann wrote this');
    await enter('ann@example.com');
    await signOut('keep');
    await enter('bob@example.com');

    expect(getNotes()).toStrictEqual([]);

    write('Bob wrote this');
    await syncNow();
    await takeNewPhone();
    await enter('bob@example.com');

    expect(getNotes()).toStrictEqual(['Bob wrote this']);

    await takeNewPhone();
    await enter('ann@example.com');

    expect(getNotes()).toStrictEqual(['Ann wrote this']);
    expect(capture).not.toHaveBeenCalled();
  });

  it('keeps the first person’s data hidden when their session just ended', async () => {
    expect.assertions(2);

    write('Ann wrote this');
    await enter('ann@example.com');
    useStatus.setState({ user: null });
    await enter('bob@example.com');

    expect(getNotes()).toStrictEqual([]);

    await signOut('keep');
    await enter('ann@example.com');

    expect(getNotes()).toStrictEqual(['Ann wrote this']);
  });

  it('drops an answer that arrives after someone else signed in', async () => {
    expect.assertions(2);

    write('Ann wrote this');
    await enter('ann@example.com');
    useStretch.setState({ entries: {}, synced: { entries: {}, profile: 1 } });

    const late = syncNow();

    useStretch.setState({ owner: 'someone-else' });
    await late;

    expect(getNotes()).toStrictEqual([]);
    expect(get().synced.entries).toStrictEqual({});
  });

  it('sends only what changed, and never lets an old change win', async () => {
    expect.assertions(3);

    const id = write('New');

    await enter('ann@example.com');

    expect(selectUnsent(get())).toHaveLength(0);

    await push([{ ...get().entries[id], note: 'Old', updatedAt: 1 }]);
    get().actions.removeEntry(id);

    expect(selectUnsent(get()).map((entry) => entry.id)).toStrictEqual([id]);

    await syncNow();
    await takeNewPhone();
    await enter('ann@example.com');

    expect(get().entries[id]).not.toHaveProperty('note');
  });

  it('sends and brings back more than fits in one request', async () => {
    expect.assertions(1);

    const entries = Array.from({ length: 1201 }, (_, index) =>
      makeEntry('2026-01-01', { id: `e${index}`, updatedAt: 1 }),
    );

    useStretch.setState({
      entries: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
    });
    await enter('ann@example.com');
    await takeNewPhone();
    await enter('ann@example.com');

    expect(Object.keys(get().entries)).toHaveLength(1201);
  });

  it('waits while offline, and catches up when the connection returns', async () => {
    expect.hasAssertions();

    await enter('ann@example.com');
    standIn.set('offline');
    write('On a plane');
    await syncNow();

    expect(useStatus.getState().problem).toBe('offline');
    expect(selectUnsent(get())).toHaveLength(1);
    expect(capture).not.toHaveBeenCalled();

    standIn.set('free');

    connection.change?.({ isConnected: false } as never);
    connection.change?.({ isConnected: true } as never);

    await waitFor(() => {
      expect(selectUnsent(get())).toHaveLength(0);
    });

    expect(useStatus.getState().problem).toBeUndefined();
  });

  it('sends a finished challenge soon after, without being asked', async () => {
    expect.assertions(2);

    await enter('ann@example.com');
    jest.useFakeTimers();
    write('Done');

    expect(selectUnsent(get())).toHaveLength(1);

    await jest.advanceTimersByTimeAsync(2100);
    jest.useRealTimers();

    expect(selectUnsent(get())).toHaveLength(0);
  });

  it('continues today’s challenge on a second phone', async () => {
    expect.assertions(1);

    const mine = get().actions.openToday(true);

    get().actions.swap(mine.id, true);

    const { id } = get().actions.openToday(true);

    get().actions.finishOnboarding();
    await enter('ann@example.com');
    await takeNewPhone();
    await enter('ann@example.com');

    expect(selectToday(get(), mine.day)?.id).toBe(id);
  });

  it('leaves nothing on the server or the phone after deleting', async () => {
    expect.assertions(4);

    write('Gone soon');
    await enter('ann@example.com');

    await expect(deleteEverything(true)).resolves.toBe('done');
    expect(getNotes()).toStrictEqual([]);
    expect(get().owner).toBeUndefined();

    await enter('ann@example.com');

    expect(getNotes()).toStrictEqual([]);
  });

  it('keeps everything when deleting fails', async () => {
    expect.assertions(2);

    write('Still here');
    await enter('ann@example.com');
    standIn.set('offline');

    await expect(deleteEverything(true)).rejects.toThrow('');
    expect(getNotes()).toStrictEqual(['Still here']);
  });
});
