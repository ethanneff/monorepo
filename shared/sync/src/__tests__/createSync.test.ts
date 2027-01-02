import {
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
import { type User } from '@shared/services';
import { AccountError } from '../accountError';
import { createSync } from '../createSync';
import { createStatus } from '../status';

const ann: User = { email: 'ann@example.com', id: 'ann' };

const noop = (): void => undefined;

/** An app with one list of changes, and an account that takes them. */
const makeApp = () => {
  const app = {
    answer: () => Promise.resolve(),
    changes: [] as string[],
    connect: undefined as NetInfoChangeHandler | undefined,
    errors: [] as unknown[],
    isPaused: false,
    owner: 'ann',
    sent: [] as string[],
    signIn: undefined as ((user: null | User) => void) | undefined,
  };
  const on: { change?: () => void; retry?: () => void } = {};
  const status = createStatus(() => app.owner);

  jest.mocked(addEventListener).mockImplementation((listener) => {
    app.connect = listener;

    return noop;
  });

  const syncNow = createSync({
    ...status,
    capture: (error) => {
      app.errors.push(error);
    },
    hasUnsent: () => app.changes.length > 0,
    isPaused: () => app.isPaused,
    pull: () => app.answer(),
    send: () => {
      app.sent.push(...app.changes.splice(0));

      return Promise.resolve();
    },
    watch: ({ change, retry }) => {
      on.change = change;
      on.retry = retry;
    },
    watchUser: (listener) => {
      app.signIn = listener;
    },
  });

  return { app, on, status, syncNow };
};

const setConnected = (
  connect: NetInfoChangeHandler | undefined,
  isConnected: boolean,
): void => {
  connect?.({ isConnected } as Parameters<NetInfoChangeHandler>[0]);
};

describe('createSync', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('sends nothing until the owner of the data signs in', async () => {
    expect.assertions(3);

    const { app, syncNow } = makeApp();

    app.changes.push('one');
    await syncNow();

    expect(app.sent).toStrictEqual([]);

    app.signIn?.({ ...ann, id: 'bob' });
    await jest.runAllTimersAsync();

    expect(app.sent).toStrictEqual([]);

    app.signIn?.(ann);
    await jest.runAllTimersAsync();

    expect(app.sent).toStrictEqual(['one']);
  });

  it('sends changes together after a pause', async () => {
    expect.assertions(2);

    const { app, on, status, syncNow } = makeApp();

    status.useStatus.setState({ user: ann });
    await syncNow();
    app.changes.push('one');
    on.change?.();
    await jest.advanceTimersByTimeAsync(1500);
    app.changes.push('two');
    on.change?.();
    await jest.advanceTimersByTimeAsync(1500);

    expect(app.sent).toStrictEqual([]);

    await jest.advanceTimersByTimeAsync(500);

    expect(app.sent).toStrictEqual(['one', 'two']);
  });

  it('says it is offline without an error, and tries when connected', async () => {
    expect.assertions(4);

    const { app, status, syncNow } = makeApp();
    const { answer } = app;

    status.useStatus.setState({ user: ann });
    app.changes.push('one');
    app.answer = () => Promise.reject(new AccountError(0));
    await syncNow();

    expect(status.useStatus.getState()).toMatchObject({
      isSyncing: false,
      problem: 'offline',
    });
    expect(app.errors).toStrictEqual([]);

    app.answer = answer;
    setConnected(app.connect, false);
    setConnected(app.connect, true);
    await jest.runAllTimersAsync();

    expect(app.sent).toStrictEqual(['one']);
    expect(status.useStatus.getState().problem).toBeUndefined();
  });

  it('rejects when the account fails, and reports it when nobody waits', async () => {
    expect.assertions(4);

    const { app, on, status, syncNow } = makeApp();
    const error = new AccountError(500);

    status.useStatus.setState({ user: ann });
    app.answer = () => Promise.reject(error);

    await expect(syncNow()).rejects.toBe(error);
    expect(status.useStatus.getState().problem).toBe('failed');
    expect(app.errors).toStrictEqual([]);

    on.retry?.();
    await jest.runAllTimersAsync();

    expect(app.errors).toStrictEqual([error]);
  });

  it('sends nothing when someone else came while it waited', async () => {
    expect.assertions(1);

    const { app, status, syncNow } = makeApp();

    status.useStatus.setState({ user: ann });
    app.changes.push('one');
    app.answer = () => {
      app.owner = 'bob';

      return Promise.resolve();
    };
    await syncNow();

    expect(app.sent).toStrictEqual([]);
  });

  it('waits while it is paused', async () => {
    expect.assertions(2);

    const { app, on, status, syncNow } = makeApp();

    status.useStatus.setState({ user: ann });
    app.changes.push('one');
    app.isPaused = true;
    await syncNow();

    expect(app.sent).toStrictEqual([]);

    app.isPaused = false;
    on.retry?.();
    await jest.runAllTimersAsync();

    expect(app.sent).toStrictEqual(['one']);
  });

  it('runs once more for a change that came during a sync', async () => {
    expect.assertions(1);

    const { app, status, syncNow } = makeApp();
    let runs = 0;

    status.useStatus.setState({ user: ann });
    app.answer = () => {
      runs += 1;

      return Promise.resolve();
    };
    await Promise.all([syncNow(), syncNow(), syncNow()]);

    expect(runs).toBe(2);
  });
});
