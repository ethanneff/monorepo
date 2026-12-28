import { describe, expect, it, jest } from '@jest/globals';
import { createServices, ServiceNotConfiguredError } from '../createServices';
import { fakeProviders } from '../testing/fakeProviders';
import { type Properties } from '../types';

const never = async () => {
  await new Promise(jest.fn());
};

const settle = async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
};

const failure = new Error('vendor down');

const throwFailure = () => {
  throw failure;
};

const empty = createServices({});

const reminder = { body: '', hour: 9, id: 'daily', minute: 0, title: '' };

const dated = { at: 1, body: '', id: 'trial', title: '' };

describe('createServices', () => {
  it('sends one event to every analytics provider', () => {
    expect.assertions(1);

    const { calls, config } = fakeProviders();

    createServices(config).analytics.track('open');

    expect(calls).toStrictEqual([
      'analyticsA.track:open',
      'analyticsB.track:open',
    ]);
  });

  it('keeps going when one provider throws', () => {
    expect.assertions(2);

    const { calls, config } = fakeProviders();
    config.analytics[0] = { ...config.analytics[0], track: throwFailure };

    createServices(config).analytics.track('open');

    expect(calls).toContain('analyticsB.track:open');
    expect(calls).toContain('errorsA.capture:vendor down');
  });

  it('keeps going when one provider rejects', async () => {
    expect.assertions(2);

    const { calls, config } = fakeProviders();
    config.analytics[0] = {
      ...config.analytics[0],
      track: () => Promise.reject(failure),
    };

    createServices(config).analytics.track('open');
    await settle();

    expect(calls).toContain('analyticsB.track:open');
    expect(calls).toContain('errorsA.capture:vendor down');
  });

  it('starts the other providers when one fails to start', () => {
    expect.assertions(1);

    const { calls, config } = fakeProviders();
    config.errors[0] = { ...config.errors[0], start: throwFailure };
    jest.spyOn(console, 'warn').mockReturnValue(undefined);

    createServices(config).start();

    expect(calls).toStrictEqual(
      expect.arrayContaining([
        'errorsB.start',
        'analyticsA.start',
        'purchases.start',
        'updates.start',
      ]),
    );
  });

  it('does not loop when an errors provider throws', () => {
    expect.assertions(3);

    const { calls, config } = fakeProviders();
    const capture = jest.fn(throwFailure);
    config.errors[0] = { ...config.errors[0], capture };
    const warn = jest.spyOn(console, 'warn').mockReturnValue(undefined);

    createServices(config).errors.capture(new Error('bug'));

    expect(capture).toHaveBeenCalledTimes(1);
    expect(calls).toStrictEqual(['errorsB.capture:bug']);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('wraps values that are not errors', () => {
    expect.assertions(1);

    const { config } = fakeProviders();
    const capture = jest.fn<(error: Error, context?: Properties) => void>();
    config.errors = [{ ...config.errors[0], capture }];

    createServices(config).errors.capture('nope');

    expect(capture).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'nope' }),
      undefined,
    );
  });

  it('applies a required update on launch', async () => {
    expect.assertions(1);

    const { calls, config } = fakeProviders();
    config.updates.check = () => Promise.resolve('required');

    createServices(config).start();
    await settle();

    expect(calls).toContain('updates.apply');
  });

  it('leaves a staged update for the next launch', async () => {
    expect.assertions(1);

    const { calls, config } = fakeProviders();
    config.updates.check = () => Promise.resolve('staged');

    createServices(config).start();
    await settle();

    expect(calls).not.toContain('updates.apply');
  });

  it('reports a failed update check', async () => {
    expect.assertions(1);

    const { calls, config } = fakeProviders();
    config.updates.check = () => Promise.reject(failure);

    createServices(config).start();
    await settle();

    expect(calls).toContain('errorsA.capture:vendor down');
  });

  it('unregisters push before signing out', async () => {
    expect.assertions(1);

    const { calls, config } = fakeProviders();

    await createServices(config).auth.signOut();

    expect(calls.slice(0, 2)).toStrictEqual([
      'push.unregister',
      'auth.signOut',
    ]);
  });

  it('signs out even when push unregister never finishes', async () => {
    expect.assertions(1);

    jest.useFakeTimers();
    const { calls, config } = fakeProviders();
    config.push.unregister = never;

    const signOut = createServices(config).auth.signOut();
    await jest.advanceTimersByTimeAsync(5000);
    await signOut;
    jest.useRealTimers();

    expect(calls).toContain('auth.signOut');
  });

  it('keeps push working when account deletion fails', async () => {
    expect.assertions(2);

    const { calls, config } = fakeProviders();
    config.auth.deleteAccount = () => Promise.reject(failure);

    await expect(createServices(config).auth.deleteAccount()).rejects.toBe(
      failure,
    );
    expect(calls).toStrictEqual([]);
  });

  it('reads the message from errors that are plain objects', () => {
    expect.assertions(1);

    const { calls, config } = fakeProviders();

    createServices(config).errors.capture({ code: '42501', message: 'denied' });

    expect(calls).toContain('errorsA.capture:denied');
  });

  it('still signs out when push unregister fails', async () => {
    expect.assertions(1);

    const { calls, config } = fakeProviders();
    config.push.unregister = () => Promise.reject(failure);

    await createServices(config).auth.signOut();

    expect(calls.slice(0, 3)).toStrictEqual([
      'errorsA.capture:vendor down',
      'errorsB.capture:vendor down',
      'auth.signOut',
    ]);
  });

  it('does nothing for passive services that are left out', async () => {
    expect.assertions(3);

    const services = createServices({});

    expect(() => {
      services.start()();
      services.analytics.track('open');
      services.analytics.screen('Home');
      services.errors.capture(new Error('bug'));
    }).not.toThrow();
    await expect(services.purchases.hasAccess('premium')).resolves.toBe(false);
    await expect(services.updates.check()).resolves.toBe('none');
  });

  it('has no subscription or reminders when they are left out', async () => {
    expect.assertions(4);

    await expect(
      empty.purchases.getSubscription('premium'),
    ).resolves.toStrictEqual({
      isActive: false,
      isTrial: false,
      willRenew: false,
    });
    await expect(empty.reminders.getPermission()).resolves.toBe('denied');
    expect(empty.purchases.onChange(jest.fn())).not.toThrow();
    expect(empty.reminders.onOpen(jest.fn())).not.toThrow();
  });

  it.each([
    ['auth', () => empty.auth.sendCode('a@b.c')],
    ['auth', () => empty.auth.deleteAccount()],
    ['auth', () => empty.auth.signOut()],
    ['purchases', () => empty.purchases.purchase('monthly')],
    ['purchases', () => empty.purchases.manage()],
    ['push', () => empty.push.register()],
    ['email', () => empty.email.send('welcome')],
    ['reminders', () => empty.reminders.setDaily(reminder)],
    ['reminders', () => empty.reminders.setOnce(dated)],
    ['reminders', () => empty.reminders.cancelAll('trial')],
  ])('rejects active calls when %s is left out', async (service, call) => {
    expect.assertions(1);

    await expect(call()).rejects.toThrow(
      new ServiceNotConfiguredError(service),
    );
  });
});
